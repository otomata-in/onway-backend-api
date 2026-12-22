/**
 * Deterministic OpenAPI 3.1 -> Standalone Strict Dart 3 Contract Generator.
 *
 * Reads `packages/contracts/openapi.json` (`components.schemas`) and emits:
 *   - `app/lib/core/api/generated/enums.dart`  (Dart 3 enhanced enums + `@JsonValue` + `.unknown` fallback)
 *   - `app/lib/core/api/generated/models.dart` (`@immutable` Dart 3 DTO classes with `const` ctor,
 *                                               `fromJson`, `toJson`, `copyWith`, `==`, `hashCode`, `toString`)
 *   - `app/lib/core/api/generated/index.dart`  (barrel export)
 *
 * Designed to compile immediately with ZERO `build_runner` step and ZERO warnings under:
 *   `strict-casts: true`, `strict-inference: true`, `strict-raw-types: true`,
 *   `avoid_dynamic_calls: true`, `always_declare_return_types: true`, `directives_ordering: true`.
 */

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

interface OpenApiSchema {
  $ref?: string;
  type?: string | string[];
  enum?: unknown[];
  const?: unknown;
  format?: string;
  default?: unknown;
  nullable?: boolean;
  description?: string;
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  additionalProperties?: boolean | OpenApiSchema;
  items?: OpenApiSchema | OpenApiSchema[];
  prefixItems?: OpenApiSchema[];
  anyOf?: OpenApiSchema[];
  oneOf?: OpenApiSchema[];
  allOf?: OpenApiSchema[];
}

interface OpenApiDocument {
  openapi: string;
  components?: {
    schemas?: Record<string, OpenApiSchema>;
  };
}

type DartTypeNode =
  | { kind: 'string' }
  | { kind: 'int' }
  | { kind: 'double' }
  | { kind: 'bool' }
  | { kind: 'object' }
  | { kind: 'enum'; name: string }
  | { kind: 'model'; name: string }
  | { kind: 'list'; item: DartTypeNode; itemNullable: boolean }
  | { kind: 'map'; value: DartTypeNode; valueNullable: boolean; isDynamicMap: boolean };

interface ResolvedField {
  jsonKey: string;
  fieldName: string;
  typeNode: DartTypeNode;
  isRequiredInJson: boolean;
  isNullableField: boolean;
  defaultDartLiteral: string | null;
}

interface ModelSpec {
  className: string;
  fields: ResolvedField[];
}

interface EnumMemberSpec {
  ident: string;
  wireValue: string;
}

interface EnumSpec {
  enumName: string;
  members: EnumMemberSpec[];
  hasNativeUnknown: boolean;
}

const DART_RESERVED_ENUM_IDENTS: Readonly<Record<string, string>> = {
  new: 'newItem',
  enum: 'enumValue',
  in: 'inList',
  default: 'defaultValue',
  switch: 'switchValue',
  case: 'caseValue',
  class: 'classValue',
  is: 'isValue',
  as: 'asValue',
  for: 'forValue',
  if: 'ifValue',
  else: 'elseValue',
  do: 'doValue',
  while: 'whileValue',
  return: 'returnValue',
  break: 'breakValue',
  continue: 'continueValue',
  throw: 'throwValue',
  rethrow: 'rethrowValue',
  try: 'tryValue',
  catch: 'catchValue',
  finally: 'finallyValue',
  void: 'voidValue',
  null: 'nullValue',
  true: 'trueValue',
  false: 'falseValue',
  var: 'varValue',
  final: 'finalValue',
  const: 'constValue',
  with: 'withValue',
  extends: 'extendsValue',
  implements: 'implementsValue',
  super: 'superValue',
  this: 'thisValue',
  assert: 'assertValue',
  part: 'partValue',
  import: 'importValue',
  export: 'exportValue',
  library: 'libraryValue',
  dynamic: 'dynamicValue',
  index: 'indexValue',
  name: 'nameValue',
  values: 'valuesOption',
  wireValue: 'wireValueOption',
  isUnknown: 'isUnknownOption',
  hashCode: 'hashCodeValue',
  runtimeType: 'runtimeTypeValue',
  toString: 'toStringValue',
  noSuchMethod: 'noSuchMethodValue',
  toJson: 'toJsonValue',
  fromJson: 'fromJsonValue',
};

const DART_RESERVED_FIELD_IDENTS: Readonly<Record<string, string>> = {
  new: 'newValue',
  enum: 'enumValue',
  in: 'inValue',
  default: 'defaultValue',
  switch: 'switchValue',
  case: 'caseValue',
  class: 'className',
  is: 'isValue',
  as: 'asValue',
  for: 'forValue',
  if: 'ifValue',
  else: 'elseValue',
  do: 'doValue',
  while: 'whileValue',
  return: 'returnValue',
  break: 'breakValue',
  continue: 'continueValue',
  throw: 'throwValue',
  rethrow: 'rethrowValue',
  try: 'tryValue',
  catch: 'catchValue',
  finally: 'finallyValue',
  void: 'voidValue',
  null: 'nullValue',
  true: 'trueValue',
  false: 'falseValue',
  var: 'varValue',
  final: 'finalValue',
  const: 'constValue',
  with: 'withValue',
  extends: 'extendsValue',
  implements: 'implementsValue',
  super: 'superValue',
  this: 'thisValue',
  assert: 'assertValue',
  hashCode: 'hashCodeField',
  runtimeType: 'runtimeTypeField',
  toString: 'toStringField',
  noSuchMethod: 'noSuchMethodField',
  toJson: 'toJsonField',
  copyWith: 'copyWithField',
};

function splitIdentifierWords(raw: string): string[] {
  const normalized = raw
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2');
  return normalized
    .split(/[^a-zA-Z0-9]+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function toPascalCase(raw: string): string {
  const words = splitIdentifierWords(raw);
  if (words.length === 0) {
    return 'GeneratedValue';
  }
  const joined = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
  return /^[0-9]/.test(joined) ? `V${joined}` : joined;
}

function toLowerCamelCase(raw: string): string {
  const words = splitIdentifierWords(raw);
  if (words.length === 0) {
    return 'value';
  }
  const [first = 'value', ...rest] = words;
  const camel =
    first.toLowerCase() +
    rest.map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  return /^[0-9]/.test(camel) ? `v${camel}` : camel;
}

function toEnumMemberIdent(wireValue: string, used: Set<string>): string {
  const base = toLowerCamelCase(wireValue);
  let candidate = DART_RESERVED_ENUM_IDENTS[base] ?? base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

function toFieldIdent(jsonKey: string, used: Set<string>): string {
  const base = /^[a-z][a-zA-Z0-9]*$/.test(jsonKey)
    ? jsonKey
    : toLowerCamelCase(jsonKey);
  let candidate = DART_RESERVED_FIELD_IDENTS[base] ?? base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

function escapeDartSingleQuoted(raw: string): string {
  return raw
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\$/g, '\\$')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r');
}

function extractRefName(ref: string): string {
  const prefix = '#/components/schemas/';
  if (!ref.startsWith(prefix)) {
    throw new Error(`Unsupported OpenAPI $ref '${ref}'`);
  }
  return ref.slice(prefix.length);
}

function isStringEnumSchema(schema: OpenApiSchema): boolean {
  if (Array.isArray(schema.enum) && schema.enum.length > 0) {
    return schema.enum.every((v) => typeof v === 'string');
  }
  return false;
}

function isNullBranch(schema: OpenApiSchema): boolean {
  return (
    schema.type === 'null' ||
    (Array.isArray(schema.enum) &&
      schema.enum.length === 1 &&
      schema.enum[0] === null)
  );
}

function isPureMetadataOrNullabilityOverlay(schema: OpenApiSchema): boolean {
  const keys = Object.keys(schema);
  if (keys.length === 0) {
    return true;
  }
  return keys.every(
    (k) => k === 'type' || k === 'nullable' || k === 'default' || k === 'description',
  );
}

function schemaHasNullType(schema: OpenApiSchema): boolean {
  if (schema.nullable === true || schema.type === 'null') {
    return true;
  }
  if (Array.isArray(schema.type) && schema.type.includes('null')) {
    return true;
  }
  return false;
}

function unwrapNullableSchema(schema: OpenApiSchema): {
  inner: OpenApiSchema;
  nullable: boolean;
} {
  let nullable = schema.nullable === true;

  // Handle OpenAPI 3.1 nullable/default $ref pattern emitted by zod-to-openapi:
  // { allOf: [{ $ref: '#/components/schemas/ItemCondition' }, { type: ['string', 'null'] }] }
  // { allOf: [{ $ref: '#/components/schemas/OtpPurpose' }, { default: 'LOGIN' }] }
  if (schema.allOf && schema.allOf.length > 0) {
    if (schema.allOf.some((branch) => schemaHasNullType(branch))) {
      nullable = true;
    }
    const overlayDefault = schema.allOf.find(
      (branch) => branch.default !== undefined,
    )?.default;
    const substantive = schema.allOf.filter(
      (branch) => !isPureMetadataOrNullabilityOverlay(branch),
    );
    if (substantive.length === 1 && substantive[0]) {
      const sub = unwrapNullableSchema(substantive[0]);
      const merged: OpenApiSchema = { ...sub.inner };
      const resolvedDefault = schema.default ?? overlayDefault;
      if (resolvedDefault !== undefined && merged.default === undefined) {
        merged.default = resolvedDefault;
      }
      return { inner: merged, nullable: nullable || sub.nullable };
    }
  }

  if (Array.isArray(schema.type)) {
    const nonNullTypes = schema.type.filter((t) => t !== 'null');
    if (nonNullTypes.length !== schema.type.length) {
      nullable = true;
    }
    if (nonNullTypes.length === 1) {
      const rest: OpenApiSchema = {
        ...schema,
        type: nonNullTypes[0],
      };
      delete rest.nullable;
      return { inner: rest, nullable };
    }
    if (nonNullTypes.length === 0) {
      return { inner: { type: 'object' }, nullable: true };
    }
  }

  const unionBranches = schema.anyOf ?? schema.oneOf;
  if (unionBranches && unionBranches.length > 0) {
    const nonNull = unionBranches.filter((b) => !isNullBranch(b));
    if (nonNull.length !== unionBranches.length) {
      nullable = true;
    }
    if (nonNull.length === 1 && nonNull[0]) {
      const sub = unwrapNullableSchema(nonNull[0]);
      const merged: OpenApiSchema = {
        ...sub.inner,
      };
      if (schema.default !== undefined && merged.default === undefined) {
        merged.default = schema.default;
      }
      return { inner: merged, nullable: nullable || sub.nullable };
    }
    if (nonNull.length > 1) {
      const copy: OpenApiSchema = { ...schema };
      if (copy.anyOf) {
        copy.anyOf = nonNull;
      }
      if (copy.oneOf) {
        copy.oneOf = nonNull;
      }
      return { inner: copy, nullable };
    }
  }

  return { inner: schema, nullable };
}

function isObjectModelSchema(schema: OpenApiSchema): boolean {
  const { inner } = unwrapNullableSchema(schema);
  if (isStringEnumSchema(inner)) {
    return false;
  }
  if (inner.allOf && inner.allOf.length > 0) {
    return true;
  }
  if (inner.properties && Object.keys(inner.properties).length > 0) {
    return true;
  }
  return inner.type === 'object' && inner.additionalProperties === undefined;
}

function mergeAllOfObjectSchema(
  schema: OpenApiSchema,
  allSchemas: Readonly<Record<string, OpenApiSchema>>,
): { properties: Record<string, OpenApiSchema>; required: Set<string> } {
  const properties: Record<string, OpenApiSchema> = {};
  const required = new Set<string>();

  const collect = (node: OpenApiSchema): void => {
    const { inner } = unwrapNullableSchema(node);
    if (inner.$ref) {
      const target = allSchemas[extractRefName(inner.$ref)];
      if (target) {
        collect(target);
      }
      return;
    }
    if (inner.allOf) {
      for (const part of inner.allOf) {
        collect(part);
      }
    }
    if (inner.properties) {
      for (const [k, v] of Object.entries(inner.properties)) {
        properties[k] = v;
      }
    }
    if (inner.required) {
      for (const reqKey of inner.required) {
        required.add(reqKey);
      }
    }
  };

  collect(schema);
  return { properties, required };
}

function dartTypeToString(node: DartTypeNode, nullable = false): string {
  const suffix = nullable ? '?' : '';
  switch (node.kind) {
    case 'string':
      return `String${suffix}`;
    case 'int':
      return `int${suffix}`;
    case 'double':
      return `double${suffix}`;
    case 'bool':
      return `bool${suffix}`;
    case 'object':
      return nullable ? 'Object?' : 'Object';
    case 'enum':
    case 'model':
      return `${node.name}${suffix}`;
    case 'list':
      return `List<${dartTypeToString(node.item, node.itemNullable)}>${suffix}`;
    case 'map':
      if (node.isDynamicMap) {
        return `Map<String, dynamic>${suffix}`;
      }
      return `Map<String, ${dartTypeToString(node.value, node.valueNullable)}>${suffix}`;
  }
}

function isCollectionOrDynamicNode(node: DartTypeNode): boolean {
  return node.kind === 'list' || node.kind === 'map' || node.kind === 'object';
}

function needsSerializationTransform(node: DartTypeNode): boolean {
  switch (node.kind) {
    case 'enum':
    case 'model':
      return true;
    case 'list':
      return needsSerializationTransform(node.item);
    case 'map':
      return !node.isDynamicMap && needsSerializationTransform(node.value);
    default:
      return false;
  }
}

function emitNonNullFromJson(
  node: DartTypeNode,
  rawExpr: string,
  depth = 0,
): string {
  switch (node.kind) {
    case 'string':
      return `${rawExpr} as String`;
    case 'int':
      return `(${rawExpr} as num).toInt()`;
    case 'double':
      return `(${rawExpr} as num).toDouble()`;
    case 'bool':
      return `${rawExpr} as bool`;
    case 'object':
      return `${rawExpr} as Object`;
    case 'enum':
      return `${node.name}.fromJson(${rawExpr})`;
    case 'model':
      return `${node.name}.fromJson(_asJsonMap(${rawExpr}))`;
    case 'list': {
      const itemVar = `item${depth}`;
      const elemDartType = dartTypeToString(node.item, node.itemNullable);
      const itemMapper = node.itemNullable
        ? `${itemVar} == null ? null : ${emitNonNullFromJson(node.item, itemVar, depth + 1)}`
        : emitNonNullFromJson(node.item, itemVar, depth + 1);
      return `_asJsonList(${rawExpr}).map<${elemDartType}>((Object? ${itemVar}) => ${itemMapper}).toList(growable: false)`;
    }
    case 'map': {
      if (node.isDynamicMap) {
        return `_asJsonMap(${rawExpr})`;
      }
      const keyVar = `k${depth}`;
      const valVar = `v${depth}`;
      const valDartType = dartTypeToString(node.value, node.valueNullable);
      const valMapper = node.valueNullable
        ? `${valVar} == null ? null : ${emitNonNullFromJson(node.value, valVar, depth + 1)}`
        : emitNonNullFromJson(node.value, valVar, depth + 1);
      return `_asJsonMap(${rawExpr}).map<String, ${valDartType}>((String ${keyVar}, Object? ${valVar}) => MapEntry<String, ${valDartType}>(${keyVar}, ${valMapper}))`;
    }
  }
}

function emitNonNullToJson(
  node: DartTypeNode,
  valExpr: string,
  depth = 0,
): string {
  if (!needsSerializationTransform(node)) {
    return valExpr;
  }
  switch (node.kind) {
    case 'enum':
    case 'model':
      return `${valExpr}.toJson()`;
    case 'list': {
      const itemVar = `item${depth}`;
      const itemInputType = dartTypeToString(node.item, node.itemNullable);
      const serializedElemType =
        node.item.kind === 'enum'
          ? `String${node.itemNullable ? '?' : ''}`
          : node.item.kind === 'model'
            ? `Map<String, dynamic>${node.itemNullable ? '?' : ''}`
            : 'Object?';
      const inner = node.itemNullable
        ? `${itemVar} == null ? null : ${emitNonNullToJson(node.item, itemVar, depth + 1)}`
        : emitNonNullToJson(node.item, itemVar, depth + 1);
      return `${valExpr}.map<${serializedElemType}>((${itemInputType} ${itemVar}) => ${inner}).toList(growable: false)`;
    }
    case 'map': {
      const keyVar = `k${depth}`;
      const valVar = `v${depth}`;
      const valInputType = dartTypeToString(node.value, node.valueNullable);
      const serializedValType =
        node.value.kind === 'enum'
          ? `String${node.valueNullable ? '?' : ''}`
          : node.value.kind === 'model'
            ? `Map<String, dynamic>${node.valueNullable ? '?' : ''}`
            : 'Object?';
      const inner = node.valueNullable
        ? `${valVar} == null ? null : ${emitNonNullToJson(node.value, valVar, depth + 1)}`
        : emitNonNullToJson(node.value, valVar, depth + 1);
      return `${valExpr}.map<String, ${serializedValType}>((String ${keyVar}, ${valInputType} ${valVar}) => MapEntry<String, ${serializedValType}>(${keyVar}, ${inner}))`;
    }
    default:
      return valExpr;
  }
}

function buildDefaultDartLiteral(
  rawDefault: unknown,
  typeNode: DartTypeNode,
  enumMap: ReadonlyMap<string, EnumSpec>,
): string | null {
  if (rawDefault === undefined || rawDefault === null) {
    return null;
  }
  switch (typeNode.kind) {
    case 'bool':
      return typeof rawDefault === 'boolean' ? String(rawDefault) : null;
    case 'int':
      return typeof rawDefault === 'number' && Number.isInteger(rawDefault)
        ? String(rawDefault)
        : null;
    case 'double':
      if (typeof rawDefault === 'number' && Number.isFinite(rawDefault)) {
        const s = String(rawDefault);
        return s.includes('.') || s.includes('e') || s.includes('E')
          ? s
          : `${s}.0`;
      }
      return null;
    case 'string':
      return typeof rawDefault === 'string'
        ? `'${escapeDartSingleQuoted(rawDefault)}'`
        : null;
    case 'enum': {
      if (typeof rawDefault !== 'string') {
        return null;
      }
      const spec = enumMap.get(typeNode.name);
      const match = spec?.members.find((m) => m.wireValue === rawDefault);
      return match ? `${typeNode.name}.${match.ident}` : null;
    }
    case 'list': {
      if (Array.isArray(rawDefault) && rawDefault.length === 0) {
        const elemType = dartTypeToString(typeNode.item, typeNode.itemNullable);
        return `const <${elemType}>[]`;
      }
      return null;
    }
    case 'map': {
      if (
        typeof rawDefault === 'object' &&
        !Array.isArray(rawDefault) &&
        Object.keys(rawDefault as Record<string, unknown>).length === 0
      ) {
        if (typeNode.isDynamicMap) {
          return 'const <String, dynamic>{}';
        }
        const valType = dartTypeToString(
          typeNode.value,
          typeNode.valueNullable,
        );
        return `const <String, ${valType}>{}`;
      }
      return null;
    }
    default:
      return null;
  }
}

function generateEnumsDart(enums: readonly EnumSpec[]): string {
  const lines: string[] = [
    '// GENERATED CODE — DO NOT EDIT BY HAND.',
    '// Source: packages/contracts/openapi.json',
    '// Regenerate via: pnpm --filter @sellox/contracts codegen:dart',
    '',
    "import 'package:freezed_annotation/freezed_annotation.dart';",
    '',
  ];

  for (const spec of enums) {
    lines.push(`enum ${spec.enumName} {`);

    const allMembers: EnumMemberSpec[] = spec.hasNativeUnknown
      ? [...spec.members]
      : [...spec.members, { ident: 'unknown', wireValue: '__UNKNOWN__' }];

    allMembers.forEach((member, idx) => {
      const escaped = escapeDartSingleQuoted(member.wireValue);
      const terminator = idx === allMembers.length - 1 ? ';' : ',';
      lines.push(`  @JsonValue('${escaped}')`);
      lines.push(`  ${member.ident}('${escaped}')${terminator}`);
    });

    lines.push('');
    lines.push(`  const ${spec.enumName}(this.wireValue);`);
    lines.push('');
    lines.push('  final String wireValue;');
    lines.push('');
    lines.push(`  bool get isUnknown => this == ${spec.enumName}.unknown;`);
    lines.push('');
    lines.push('  String toJson() => wireValue;');
    lines.push('');
    lines.push(`  static ${spec.enumName} fromJson(Object? raw) => switch (raw) {`);
    for (const member of spec.members) {
      const escaped = escapeDartSingleQuoted(member.wireValue);
      lines.push(`    '${escaped}' => ${spec.enumName}.${member.ident},`);
    }
    lines.push(`    _ => ${spec.enumName}.unknown,`);
    lines.push('  };');
    lines.push('}');
    lines.push('');
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

function generateModelsDart(models: readonly ModelSpec[]): string {
  const lines: string[] = [
    '// GENERATED CODE — DO NOT EDIT BY HAND.',
    '// Source: packages/contracts/openapi.json',
    '// Regenerate via: pnpm --filter @sellox/contracts codegen:dart',
    '',
    "import 'package:freezed_annotation/freezed_annotation.dart';",
    '',
    "import 'enums.dart';",
    '',
    'const DeepCollectionEquality _deepEquals = DeepCollectionEquality();',
    'const Object _unset = Object();',
    '',
    'Map<String, dynamic> _asJsonMap(Object? raw) {',
    '  if (raw is Map<String, dynamic>) {',
    '    return raw;',
    '  }',
    '  if (raw is Map<Object?, Object?>) {',
    '    return raw.map<String, dynamic>(',
    '      (Object? key, Object? value) =>',
    '          MapEntry<String, dynamic>(key.toString(), value),',
    '    );',
    '  }',
    "  throw FormatException('Expected JSON object map, got ${raw.runtimeType}');",
    '}',
    '',
    'List<Object?> _asJsonList(Object? raw) {',
    '  if (raw is List<Object?>) {',
    '    return raw;',
    '  }',
    "  throw FormatException('Expected JSON array list, got ${raw.runtimeType}');",
    '}',
    '',
  ];

  for (const model of models) {
    lines.push('@immutable');
    lines.push(`class ${model.className} {`);

    // 1. const Generative Constructor
    if (model.fields.length === 0) {
      lines.push(`  const ${model.className}();`);
    } else {
      lines.push(`  const ${model.className}({`);
      for (const field of model.fields) {
        if (field.defaultDartLiteral !== null && !field.isNullableField) {
          lines.push(
            `    this.${field.fieldName} = ${field.defaultDartLiteral},`,
          );
        } else if (!field.isNullableField) {
          lines.push(`    required this.${field.fieldName},`);
        } else {
          lines.push(`    this.${field.fieldName},`);
        }
      }
      lines.push('  });');
    }

    lines.push('');

    // 2. factory fromJson
    if (model.fields.length === 0) {
      lines.push(
        `  factory ${model.className}.fromJson(Map<String, dynamic> _) => const ${model.className}();`,
      );
    } else {
      lines.push(
        `  factory ${model.className}.fromJson(Map<String, dynamic> json) {`,
      );
      lines.push('    final Map<String, Object?> data = json;');
      lines.push(`    return ${model.className}(`);
      for (const field of model.fields) {
        const keyLit = `'${escapeDartSingleQuoted(field.jsonKey)}'`;
        const access = `data[${keyLit}]`;
        let parseExpr: string;

        if (field.isNullableField) {
          switch (field.typeNode.kind) {
            case 'object':
              parseExpr = access;
              break;
            case 'string':
              parseExpr = `${access} as String?`;
              break;
            case 'bool':
              parseExpr = `${access} as bool?`;
              break;
            case 'int':
              parseExpr = `(${access} as num?)?.toInt()`;
              break;
            case 'double':
              parseExpr = `(${access} as num?)?.toDouble()`;
              break;
            default:
              parseExpr = `${access} == null ? null : ${emitNonNullFromJson(field.typeNode, access)}`;
              break;
          }
        } else if (field.defaultDartLiteral !== null) {
          switch (field.typeNode.kind) {
            case 'string':
              parseExpr = `(${access} as String?) ?? ${field.defaultDartLiteral}`;
              break;
            case 'bool':
              parseExpr = `(${access} as bool?) ?? ${field.defaultDartLiteral}`;
              break;
            case 'int':
              parseExpr = `(${access} as num?)?.toInt() ?? ${field.defaultDartLiteral}`;
              break;
            case 'double':
              parseExpr = `(${access} as num?)?.toDouble() ?? ${field.defaultDartLiteral}`;
              break;
            default:
              parseExpr = `${access} == null ? ${field.defaultDartLiteral} : ${emitNonNullFromJson(field.typeNode, access)}`;
              break;
          }
        } else {
          parseExpr = emitNonNullFromJson(field.typeNode, access);
        }

        lines.push(`      ${field.fieldName}: ${parseExpr},`);
      }
      lines.push('    );');
      lines.push('  }');
    }

    // 3. Final fields
    if (model.fields.length > 0) {
      lines.push('');
      for (const field of model.fields) {
        const dartType = dartTypeToString(
          field.typeNode,
          field.isNullableField,
        );
        lines.push(`  final ${dartType} ${field.fieldName};`);
      }
    }

    // 4. toJson()
    lines.push('');
    if (model.fields.length === 0) {
      lines.push(
        '  Map<String, dynamic> toJson() => <String, dynamic>{};',
      );
    } else {
      lines.push('  Map<String, dynamic> toJson() => <String, dynamic>{');
      for (const field of model.fields) {
        const keyLit = `'${escapeDartSingleQuoted(field.jsonKey)}'`;
        const ref = field.fieldName;

        if (field.isNullableField) {
          if (field.isRequiredInJson) {
            if (!needsSerializationTransform(field.typeNode)) {
              lines.push(`    ${keyLit}: ${ref},`);
            } else if (
              field.typeNode.kind === 'enum' ||
              field.typeNode.kind === 'model'
            ) {
              lines.push(`    ${keyLit}: ${ref}?.toJson(),`);
            } else {
              const transformed = emitNonNullToJson(field.typeNode, ref).replace(
                `${ref}.map`,
                `${ref}?.map`,
              );
              lines.push(`    ${keyLit}: ${transformed},`);
            }
          } else {
            const nonNullExpr = needsSerializationTransform(field.typeNode)
              ? emitNonNullToJson(field.typeNode, `${ref}!`)
              : ref;
            lines.push(`    if (${ref} != null) ${keyLit}: ${nonNullExpr},`);
          }
        } else {
          lines.push(
            `    ${keyLit}: ${emitNonNullToJson(field.typeNode, ref)},`,
          );
        }
      }
      lines.push('  };');
    }

    // 5. copyWith()
    lines.push('');
    if (model.fields.length === 0) {
      lines.push(`  ${model.className} copyWith() => const ${model.className}();`);
    } else {
      lines.push(`  ${model.className} copyWith({`);
      for (const field of model.fields) {
        if (field.isNullableField) {
          lines.push(`    Object? ${field.fieldName} = _unset,`);
        } else {
          const dartType = dartTypeToString(field.typeNode, true);
          lines.push(`    ${dartType} ${field.fieldName},`);
        }
      }
      lines.push(`  }) => ${model.className}(`);
      for (const field of model.fields) {
        if (field.isNullableField) {
          const nullableDartType = dartTypeToString(field.typeNode, true);
          const castExpr =
            nullableDartType === 'Object?'
              ? field.fieldName
              : `${field.fieldName} as ${nullableDartType}`;
          lines.push(
            `    ${field.fieldName}: identical(${field.fieldName}, _unset) ? this.${field.fieldName} : ${castExpr},`,
          );
        } else {
          lines.push(
            `    ${field.fieldName}: ${field.fieldName} ?? this.${field.fieldName},`,
          );
        }
      }
      lines.push('  );');
    }

    // 6. Structural equality (==) & hashCode (Object.hashAll avoids 20-arg limit)
    lines.push('');
    lines.push('  @override');
    if (model.fields.length === 0) {
      lines.push(
        `  bool operator ==(Object other) => identical(this, other) || other is ${model.className};`,
      );
      lines.push('');
      lines.push('  @override');
      lines.push(`  int get hashCode => (${model.className}).hashCode;`);
    } else {
      lines.push('  bool operator ==(Object other) =>');
      lines.push('      identical(this, other) ||');
      lines.push(`      (other is ${model.className} &&`);
      model.fields.forEach((field, idx) => {
        const suffix = idx === model.fields.length - 1 ? ');' : ' &&';
        if (isCollectionOrDynamicNode(field.typeNode)) {
          lines.push(
            `          _deepEquals.equals(other.${field.fieldName}, ${field.fieldName})${suffix}`,
          );
        } else {
          lines.push(
            `          other.${field.fieldName} == ${field.fieldName}${suffix}`,
          );
        }
      });

      lines.push('');
      lines.push('  @override');
      lines.push('  int get hashCode => Object.hashAll(<Object?>[');
      lines.push('    runtimeType,');
      for (const field of model.fields) {
        if (isCollectionOrDynamicNode(field.typeNode)) {
          lines.push(`    _deepEquals.hash(${field.fieldName}),`);
        } else {
          lines.push(`    ${field.fieldName},`);
        }
      }
      lines.push('  ]);');
    }

    // 7. toString()
    lines.push('');
    lines.push('  @override');
    if (model.fields.length === 0) {
      lines.push(`  String toString() => '${model.className}()';`);
    } else {
      const preview = model.fields
        .map((f) => `${f.fieldName}: $${f.fieldName}`)
        .join(', ');
      lines.push(`  String toString() => '${model.className}(${preview})';`);
    }

    lines.push('}');
    lines.push('');
  }

  return `${lines.join('\n').trimEnd()}\n`;
}

function generateIndexDart(): string {
  return [
    '// GENERATED CODE — DO NOT EDIT BY HAND.',
    '// Source: packages/contracts/openapi.json',
    '// Regenerate via: pnpm --filter @sellox/contracts codegen:dart',
    '',
    "export 'enums.dart';",
    "export 'models.dart';",
    '',
  ].join('\n');
}

export function runDartContractCodegen(): void {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const repoRoot = resolve(scriptDir, '../..');
  const openApiPath = resolve(repoRoot, 'packages/contracts/openapi.json');
  const outputDir = resolve(repoRoot, 'app/lib/core/api/generated');

  const rawJson = readFileSync(openApiPath, 'utf8');
  const doc = JSON.parse(rawJson) as OpenApiDocument;
  const schemas = doc.components?.schemas ?? {};

  const enumNames = new Set<string>();
  const modelNames = new Set<string>();

  function fingerprintSchema(s: OpenApiSchema): string {
    const { inner } = unwrapNullableSchema(s);
    const clone: Record<string, unknown> = {};
    for (const key of Object.keys(inner).sort()) {
      if (key === 'default' || key === 'description') continue;
      clone[key] = (inner as Record<string, unknown>)[key];
    }
    return JSON.stringify(clone);
  }

  const canonicalModelByFingerprint = new Map<string, string>();
  const canonicalEnumByFingerprint = new Map<string, string>();

  for (const name of Object.keys(schemas).sort()) {
    const schema = schemas[name];
    if (!schema) continue;
    if (isStringEnumSchema(schema)) {
      enumNames.add(name);
      const fp = fingerprintSchema(schema);
      if (!canonicalEnumByFingerprint.has(fp)) {
        canonicalEnumByFingerprint.set(fp, name);
      }
    } else if (isObjectModelSchema(schema)) {
      modelNames.add(name);
      const fp = fingerprintSchema(schema);
      if (!canonicalModelByFingerprint.has(fp)) {
        canonicalModelByFingerprint.set(fp, name);
      }
    }
  }

  // 1. Build sorted EnumSpecs
  const enumMap = new Map<string, EnumSpec>();
  for (const enumName of [...enumNames].sort()) {
    const schema = schemas[enumName];
    if (!schema || !Array.isArray(schema.enum)) continue;

    const usedIdents = new Set<string>();
    const members: EnumMemberSpec[] = [];
    for (const rawVal of schema.enum) {
      if (typeof rawVal !== 'string') continue;
      const ident = toEnumMemberIdent(rawVal, usedIdents);
      members.push({ ident, wireValue: rawVal });
    }

    const hasNativeUnknown = members.some((m) => m.ident === 'unknown');
    enumMap.set(enumName, {
      enumName,
      members,
      hasNativeUnknown,
    });
  }

  // Also track inline enums / inline models lifted during property traversal
  const inlineModels = new Map<string, OpenApiSchema>();

  function registerSyntheticEnum(
    suggestedName: string,
    values: readonly string[],
    rawInner: OpenApiSchema,
  ): string {
    const fp = fingerprintSchema(rawInner);
    const existingCanonical = canonicalEnumByFingerprint.get(fp);
    if (existingCanonical) {
      return existingCanonical;
    }

    let name = suggestedName;
    let idx = 2;
    while (enumMap.has(name) || modelNames.has(name)) {
      const existing = enumMap.get(name);
      if (
        existing &&
        existing.members.length === values.length &&
        existing.members.every((m, i) => m.wireValue === values[i])
      ) {
        return name;
      }
      name = `${suggestedName}${idx}`;
      idx += 1;
    }

    const usedIdents = new Set<string>();
    const members: EnumMemberSpec[] = values.map((v) => ({
      ident: toEnumMemberIdent(v, usedIdents),
      wireValue: v,
    }));
    enumMap.set(name, {
      enumName: name,
      members,
      hasNativeUnknown: members.some((m) => m.ident === 'unknown'),
    });
    enumNames.add(name);
    canonicalEnumByFingerprint.set(fp, name);
    return name;
  }

  function registerInlineModel(
    suggestedName: string,
    schema: OpenApiSchema,
  ): string {
    const fp = fingerprintSchema(schema);
    const existingCanonical = canonicalModelByFingerprint.get(fp);
    if (existingCanonical) {
      return existingCanonical;
    }

    let name = suggestedName;
    let idx = 2;
    while (
      modelNames.has(name) ||
      enumNames.has(name) ||
      inlineModels.has(name)
    ) {
      name = `${suggestedName}${idx}`;
      idx += 1;
    }
    inlineModels.set(name, schema);
    modelNames.add(name);
    canonicalModelByFingerprint.set(fp, name);
    return name;
  }

  function resolveTypeNode(
    rawSchema: OpenApiSchema,
    contextName: string,
  ): { node: DartTypeNode; nullable: boolean } {
    const { inner, nullable } = unwrapNullableSchema(rawSchema);

    if (inner.$ref) {
      const targetName = extractRefName(inner.$ref);
      if (enumNames.has(targetName)) {
        return { node: { kind: 'enum', name: targetName }, nullable };
      }
      if (modelNames.has(targetName)) {
        return { node: { kind: 'model', name: targetName }, nullable };
      }
      const targetSchema = schemas[targetName];
      if (targetSchema) {
        const sub = resolveTypeNode(targetSchema, targetName);
        return { node: sub.node, nullable: nullable || sub.nullable };
      }
      return { node: { kind: 'object' }, nullable };
    }

    if (isStringEnumSchema(inner)) {
      const values = (inner.enum ?? []).filter(
        (v): v is string => typeof v === 'string',
      );
      // Single-value string enum or multi-value inline enum -> lift to named enum
      const liftedEnumName = registerSyntheticEnum(contextName, values, inner);
      return { node: { kind: 'enum', name: liftedEnumName }, nullable };
    }

    if (typeof inner.const === 'string') {
      return { node: { kind: 'string' }, nullable };
    }
    if (typeof inner.const === 'boolean') {
      return { node: { kind: 'bool' }, nullable };
    }
    if (typeof inner.const === 'number') {
      return {
        node: { kind: Number.isInteger(inner.const) ? 'int' : 'double' },
        nullable,
      };
    }

    if (inner.type === 'string') {
      return { node: { kind: 'string' }, nullable };
    }
    if (inner.type === 'integer') {
      return { node: { kind: 'int' }, nullable };
    }
    if (inner.type === 'number') {
      return { node: { kind: 'double' }, nullable };
    }
    if (inner.type === 'boolean') {
      return { node: { kind: 'bool' }, nullable };
    }

    if (inner.type === 'array') {
      if (inner.prefixItems && inner.prefixItems.length > 0) {
        const resolvedTupleItems = inner.prefixItems.map((item, idx) =>
          resolveTypeNode(item, `${contextName}Tuple${idx}`),
        );
        const first = resolvedTupleItems[0];
        const firstStr = first
          ? dartTypeToString(first.node, first.nullable)
          : 'Object?';
        const allSame =
          first !== undefined &&
          resolvedTupleItems.every(
            (r) => dartTypeToString(r.node, r.nullable) === firstStr,
          );
        if (allSame && first) {
          return {
            node: {
              kind: 'list',
              item: first.node,
              itemNullable: first.nullable,
            },
            nullable,
          };
        }
        return {
          node: {
            kind: 'list',
            item: { kind: 'object' },
            itemNullable: true,
          },
          nullable,
        };
      }

      if (inner.items && !Array.isArray(inner.items)) {
        const elem = resolveTypeNode(inner.items, `${contextName}Item`);
        return {
          node: {
            kind: 'list',
            item: elem.node,
            itemNullable: elem.nullable,
          },
          nullable,
        };
      }

      return {
        node: {
          kind: 'list',
          item: { kind: 'object' },
          itemNullable: true,
        },
        nullable,
      };
    }

    if (
      (inner.properties && Object.keys(inner.properties).length > 0) ||
      (inner.allOf && inner.allOf.length > 0)
    ) {
      const inlineModelName = registerInlineModel(contextName, inner);
      return { node: { kind: 'model', name: inlineModelName }, nullable };
    }

    if (inner.type === 'object') {
      if (
        inner.additionalProperties === undefined ||
        inner.additionalProperties === true ||
        (typeof inner.additionalProperties === 'object' &&
          Object.keys(inner.additionalProperties).length === 0)
      ) {
        return {
          node: {
            kind: 'map',
            value: { kind: 'object' },
            valueNullable: true,
            isDynamicMap: true,
          },
          nullable,
        };
      }

      if (inner.additionalProperties === false) {
        return {
          node: {
            kind: 'map',
            value: { kind: 'object' },
            valueNullable: true,
            isDynamicMap: true,
          },
          nullable,
        };
      }

      const valType = resolveTypeNode(
        inner.additionalProperties,
        `${contextName}Value`,
      );
      if (valType.node.kind === 'object') {
        return {
          node: {
            kind: 'map',
            value: { kind: 'object' },
            valueNullable: true,
            isDynamicMap: true,
          },
          nullable,
        };
      }
      return {
        node: {
          kind: 'map',
          value: valType.node,
          valueNullable: valType.nullable,
          isDynamicMap: false,
        },
        nullable,
      };
    }

    // Heterogeneous union (`anyOf` / `oneOf`) or untyped `z.unknown()`
    return { node: { kind: 'object' }, nullable };
  }

  function buildModelSpec(className: string, schema: OpenApiSchema): ModelSpec {
    const { properties, required } = mergeAllOfObjectSchema(schema, schemas);
    const usedFieldIdents = new Set<string>();
    const fields: ResolvedField[] = [];

    for (const jsonKey of Object.keys(properties)) {
      const propSchema = properties[jsonKey];
      if (!propSchema) continue;

      const fieldName = toFieldIdent(jsonKey, usedFieldIdents);
      const contextName = `${className}${toPascalCase(jsonKey)}`;
      const resolved = resolveTypeNode(propSchema, contextName);
      const isRequiredInJson = required.has(jsonKey);

      const effectiveDefault =
        propSchema.default ?? unwrapNullableSchema(propSchema).inner.default;
      const defaultLiteral = !resolved.nullable
        ? buildDefaultDartLiteral(effectiveDefault, resolved.node, enumMap)
        : null;

      const isNullableField =
        resolved.nullable || (!isRequiredInJson && defaultLiteral === null);

      fields.push({
        jsonKey,
        fieldName,
        typeNode: resolved.node,
        isRequiredInJson,
        isNullableField,
        defaultDartLiteral: defaultLiteral,
      });
    }

    return { className, fields };
  }

  const builtModels = new Map<string, ModelSpec>();
  for (const name of [...modelNames].sort()) {
    const schema = schemas[name];
    if (schema) {
      builtModels.set(name, buildModelSpec(name, schema));
    }
  }

  // Process any inline models discovered while building top-level models (transitively)
  let processedInline = true;
  while (processedInline) {
    processedInline = false;
    for (const [inlineName, inlineSchema] of [...inlineModels.entries()]) {
      if (!builtModels.has(inlineName)) {
        builtModels.set(inlineName, buildModelSpec(inlineName, inlineSchema));
        processedInline = true;
      }
    }
  }

  const sortedEnums = [...enumMap.values()].sort((a, b) =>
    a.enumName < b.enumName ? -1 : a.enumName > b.enumName ? 1 : 0,
  );
  const sortedModels = [...builtModels.values()].sort((a, b) =>
    a.className < b.className ? -1 : a.className > b.className ? 1 : 0,
  );

  mkdirSync(outputDir, { recursive: true });
  writeFileSync(
    resolve(outputDir, 'enums.dart'),
    generateEnumsDart(sortedEnums),
    'utf8',
  );
  writeFileSync(
    resolve(outputDir, 'models.dart'),
    generateModelsDart(sortedModels),
    'utf8',
  );
  writeFileSync(resolve(outputDir, 'index.dart'), generateIndexDart(), 'utf8');
}

const entryArg = process.argv[1];
if (entryArg && resolve(entryArg) === fileURLToPath(import.meta.url)) {
  runDartContractCodegen();
}
