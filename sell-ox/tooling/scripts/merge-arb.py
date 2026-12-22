#!/usr/bin/env python3
"""
Deterministic Bilingual (`en` / `ml`) ARB Fragment Merger & Parity Validator.

Merges feature ARB slices from:
  - app/lib/core/l10n/arb/fragments/*_{en,ml}.arb
  - app/lib/features/*/l10n/*_{en,ml}.arb (optional feature-local fragments)
into:
  - app/lib/core/l10n/arb/app_en.arb
  - app/lib/core/l10n/arb/app_ml.arb

Enforces:
  1. Zero duplicate message keys across distinct fragments (prints exact conflicting files & keys).
  2. 1:1 fragment pair parity (`<scope>_en.arb` <-> `<scope>_ml.arb`).
  3. 1:1 merged key parity between `en` and `ml`.
  4. Identical ICU `{placeholder}` sets across `en` and `ml` translations (plus non-empty values in `--strict`).
  5. `--check` mode for CI zero-drift verification without mutating files on disk.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

SUPPORTED_LOCALES = ("en", "ml")


def extract_icu_placeholders(text: str) -> set[str]:
    """Extract top-level ICU placeholder names from an ARB message string."""
    placeholders: set[str] = set()
    n = len(text)
    i = 0
    while i < n:
        ch = text[i]
        # Skip single-quoted escaped braces in ICU syntax (e.g. '{')
        if ch == "'":
            if i + 1 < n and text[i + 1] == "'":
                i += 2
                continue
            end_quote = text.find("'", i + 1)
            if end_quote == -1:
                break
            i = end_quote + 1
            continue
        if ch == "{":
            depth = 1
            j = i + 1
            while j < n and depth > 0:
                if text[j] == "'":
                    if j + 1 < n and text[j + 1] == "'":
                        j += 2
                        continue
                    end_q = text.find("'", j + 1)
                    j = (end_q + 1) if end_q != -1 else n
                    continue
                if text[j] == "{":
                    depth += 1
                elif text[j] == "}":
                    depth -= 1
                j += 1
            if depth == 0:
                inner = text[i + 1 : j - 1].strip()
                if inner:
                    name = inner.split(",", 1)[0].strip()
                    if name and name.isidentifier():
                        placeholders.add(name)
            i = j
        else:
            i += 1
    return placeholders


def load_json_file(path: Path) -> dict[str, Any]:
    try:
        raw = path.read_text(encoding="utf-8")
        data = json.loads(raw)
    except Exception as exc:
        raise ValueError(f"Failed to parse JSON in {path}: {exc}") from exc
    if not isinstance(data, dict):
        raise ValueError(f"ARB root must be a JSON object in {path}")
    return data


def discover_fragment_groups(
    repo_root: Path,
    arb_dir: Path,
    custom_arb_dir: bool = False,
) -> dict[str, dict[str, Path]]:
    """Return mapping of logical fragment scope -> {'en': Path, 'ml': Path}."""
    search_dirs: list[Path] = []
    fragments_dir = arb_dir / "fragments"
    if fragments_dir.is_dir():
        search_dirs.append(fragments_dir)

    if not custom_arb_dir:
        features_dir = repo_root / "app" / "lib" / "features"
        if features_dir.is_dir():
            for l10n_dir in sorted(features_dir.glob("*/l10n")):
                if l10n_dir.is_dir():
                    search_dirs.append(l10n_dir)

    groups: dict[str, dict[str, Path]] = {}
    for directory in search_dirs:
        for arb_path in sorted(directory.glob("*.arb")):
            stem = arb_path.stem
            matched_locale: str | None = None
            scope_prefix: str | None = None
            for loc in SUPPORTED_LOCALES:
                suffix = f"_{loc}"
                if stem.endswith(suffix) and len(stem) > len(suffix):
                    matched_locale = loc
                    scope_prefix = stem[: -len(suffix)]
                    break
            if matched_locale is None or scope_prefix is None:
                raise ValueError(
                    f"Fragment {arb_path} must be named '<scope>_en.arb' or '<scope>_ml.arb'"
                )
            try:
                rel_dir = directory.relative_to(repo_root).as_posix()
            except ValueError:
                rel_dir = directory.as_posix()
            group_key = f"{rel_dir}/{scope_prefix}"
            groups.setdefault(group_key, {})[matched_locale] = arb_path
    return groups


def serialize_arb(locale: str, entries: dict[str, Any]) -> str:
    """Format ARB deterministically: @@locale first, then sorted message keys + @metadata."""
    ordered: dict[str, Any] = {"@@locale": locale}
    message_keys = sorted(k for k in entries if not k.startswith("@"))
    for key in message_keys:
        ordered[key] = entries[key]
        meta_key = f"@{key}"
        if meta_key in entries:
            ordered[meta_key] = entries[meta_key]

    # Preserve any orphan @-prefixed metadata keys (excluding @@locale) deterministically at end
    for key in sorted(k for k in entries if k.startswith("@") and k != "@@locale"):
        if key not in ordered:
            ordered[key] = entries[key]

    return json.dumps(ordered, ensure_ascii=False, indent=2) + "\n"


def validate_parity(
    merged_by_locale: dict[str, dict[str, Any]],
    strict: bool,
) -> list[str]:
    errors: list[str] = []
    en_entries = merged_by_locale["en"]
    ml_entries = merged_by_locale["ml"]

    en_keys = {k for k in en_entries if not k.startswith("@")}
    ml_keys = {k for k in ml_entries if not k.startswith("@")}

    missing_in_ml = sorted(en_keys - ml_keys)
    missing_in_en = sorted(ml_keys - en_keys)
    if missing_in_ml:
        errors.append(f"Keys present in 'en' but missing in 'ml': {', '.join(missing_in_ml)}")
    if missing_in_en:
        errors.append(f"Keys present in 'ml' but missing in 'en': {', '.join(missing_in_en)}")

    shared_keys = sorted(en_keys & ml_keys)
    for key in shared_keys:
        en_val = en_entries[key]
        ml_val = ml_entries[key]
        if not isinstance(en_val, str):
            errors.append(f"Key '{key}' in 'en' must be a string (got {type(en_val).__name__})")
            continue
        if not isinstance(ml_val, str):
            errors.append(f"Key '{key}' in 'ml' must be a string (got {type(ml_val).__name__})")
            continue

        if strict:
            if not en_val.strip():
                errors.append(f"Key '{key}' has empty translation in 'en'")
            if not ml_val.strip():
                errors.append(f"Key '{key}' has empty translation in 'ml'")

        en_ph = extract_icu_placeholders(en_val)
        ml_ph = extract_icu_placeholders(ml_val)
        if en_ph != ml_ph:
            errors.append(
                f"Placeholder mismatch on key '{key}': en={sorted(en_ph)} vs ml={sorted(ml_ph)}"
            )

        meta = en_entries.get(f"@{key}")
        if strict and isinstance(meta, dict) and isinstance(meta.get("placeholders"), dict):
            declared_ph = set(meta["placeholders"].keys())
            if en_ph and declared_ph != en_ph:
                errors.append(
                    f"Metadata '@{key}.placeholders' ({sorted(declared_ph)}) "
                    f"does not match ICU placeholders ({sorted(en_ph)})"
                )

    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Merge and validate bilingual Sell-Ox Flutter ARB files (en / ml)."
    )
    parser.add_argument(
        "--arb-dir",
        type=Path,
        default=None,
        help="Target ARB directory (defaults to <repo>/app/lib/core/l10n/arb).",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Validate fragments, parity, and verify app_{en,ml}.arb have zero drift without writing.",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Enforce strict non-empty values, placeholder parity, and metadata consistency.",
    )
    args = parser.parse_args(argv)

    repo_root = Path(__file__).resolve().parents[2]
    arb_dir: Path = (
        args.arb_dir.resolve()
        if args.arb_dir is not None
        else (repo_root / "app" / "lib" / "core" / "l10n" / "arb")
    )

    target_files = {loc: arb_dir / f"app_{loc}.arb" for loc in SUPPORTED_LOCALES}
    errors: list[str] = []

    try:
        groups = discover_fragment_groups(
            repo_root,
            arb_dir,
            custom_arb_dir=(args.arb_dir is not None),
        )
    except ValueError as exc:
        print(f"[merge-arb] ERROR: {exc}", file=sys.stderr)
        return 1

    # Verify every fragment group has both en and ml files
    for group_key, locale_files in sorted(groups.items()):
        missing_locales = [loc for loc in SUPPORTED_LOCALES if loc not in locale_files]
        if missing_locales:
            present = ", ".join(str(p) for p in locale_files.values())
            errors.append(
                f"Fragment scope '{group_key}' is missing locale(s) {missing_locales} (found: {present})"
            )

    if errors:
        for err in errors:
            print(f"[merge-arb] ERROR: {err}", file=sys.stderr)
        return 1

    # Load existing base app_{en,ml}.arb if present
    base_by_locale: dict[str, dict[str, Any]] = {"en": {}, "ml": {}}
    any_target_exists = any(p.is_file() for p in target_files.values())
    if any_target_exists:
        for loc, path in target_files.items():
            if not path.is_file():
                errors.append(f"Missing target ARB file for locale '{loc}': {path}")
            else:
                try:
                    data = load_json_file(path)
                    declared_locale = data.get("@@locale")
                    if strict_check := (args.strict and declared_locale != loc):
                        if strict_check:
                            errors.append(
                                f"{path} declares @@locale='{declared_locale}' (expected '{loc}')"
                            )
                    base_by_locale[loc] = data
                except ValueError as exc:
                    errors.append(str(exc))

    if errors:
        for err in errors:
            print(f"[merge-arb] ERROR: {err}", file=sys.stderr)
        return 1

    # If neither fragments nor target ARB files exist yet (e.g., pre-scaffold check), exit cleanly
    if not groups and not any_target_exists:
        print(f"[merge-arb] No ARB files or fragments found under {arb_dir} yet; nothing to merge.")
        return 0

    # Collect fragments and detect inter-fragment collisions
    fragment_entries: dict[str, dict[str, Any]] = {"en": {}, "ml": {}}
    key_origin: dict[str, dict[str, Path]] = {"en": {}, "ml": {}}

    for group_key, locale_files in sorted(groups.items()):
        for loc in SUPPORTED_LOCALES:
            frag_path = locale_files[loc]
            try:
                data = load_json_file(frag_path)
            except ValueError as exc:
                errors.append(str(exc))
                continue

            declared_locale = data.get("@@locale")
            if declared_locale is not None and declared_locale != loc:
                errors.append(
                    f"{frag_path} declares @@locale='{declared_locale}' (expected '{loc}')"
                )

            for key, value in data.items():
                if key == "@@locale":
                    continue
                if not key.startswith("@"):
                    prev_path = key_origin[loc].get(key)
                    if prev_path is not None:
                        errors.append(
                            f"Duplicate ARB key '{key}' ({loc}) in '{frag_path}' "
                            f"and '{prev_path}'"
                        )
                        continue
                    key_origin[loc][key] = frag_path
                fragment_entries[loc][key] = value

    if errors:
        for err in errors:
            print(f"[merge-arb] ERROR: {err}", file=sys.stderr)
        return 1

    # Compose merged dictionaries: preserve base keys, apply fragment keys idempotently
    merged_by_locale: dict[str, dict[str, Any]] = {}
    for loc in SUPPORTED_LOCALES:
        merged = dict(base_by_locale[loc])
        merged["@@locale"] = loc
        for key, value in fragment_entries[loc].items():
            merged[key] = value
        merged_by_locale[loc] = merged

    parity_errors = validate_parity(merged_by_locale, strict=args.strict)
    if parity_errors:
        for err in parity_errors:
            print(f"[merge-arb] ERROR: {err}", file=sys.stderr)
        return 1

    rendered = {loc: serialize_arb(loc, merged_by_locale[loc]) for loc in SUPPORTED_LOCALES}

    if args.check:
        drift_errors: list[str] = []
        for loc, path in target_files.items():
            if not path.is_file():
                drift_errors.append(f"Target ARB file {path} does not exist on disk.")
                continue
            current = path.read_text(encoding="utf-8")
            if groups:
                if current != rendered[loc]:
                    drift_errors.append(
                        f"{path} is out of sync with merged fragments. Run 'pnpm arb:merge'."
                    )
        if drift_errors:
            for err in drift_errors:
                print(f"[merge-arb] DRIFT: {err}", file=sys.stderr)
            return 1
        key_count = sum(1 for k in merged_by_locale["en"] if not k.startswith("@"))
        print(
            f"[merge-arb] OK (--check): {key_count} bilingual keys verified across "
            f"{len(groups)} fragment scope(s)."
        )
        return 0

    arb_dir.mkdir(parents=True, exist_ok=True)
    for loc, path in target_files.items():
        path.write_text(rendered[loc], encoding="utf-8")

    key_count = sum(1 for k in merged_by_locale["en"] if not k.startswith("@"))
    print(
        f"[merge-arb] Merged {len(groups)} fragment scope(s) -> {key_count} bilingual keys "
        f"written to {target_files['en']} and {target_files['ml']}."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
