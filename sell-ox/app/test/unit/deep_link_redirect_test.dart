import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/router/app_router.dart';

void main() {
  String? redirect(AuthState auth, {void Function(String)? onDefer}) {
    final uri = Uri.parse('sellox://listing/SX-7K3P9Q');
    return evaluateAppRedirect(
      forceUpdate: false,
      auth: auth,
      onboardingCompleted: true,
      pendingDeepLink: null,
      matchedLocation: uri.path,
      uri: uri,
      onDeferDeepLink: onDefer,
    );
  }

  test('turns a sellox:// link into an app path', () {
    expect(redirect(const AuthGuest()), '/listing/SX-7K3P9Q');
  });

  test('holds the link while the session is restoring', () {
    String? held;
    final target = redirect(const AuthRestoring(), onDefer: (p) => held = p);

    expect(target, '/splash');
    expect(held, '/listing/SX-7K3P9Q');
  });
}
