"""
Comprehensive tests for authentication & accounts app.
Run with: python manage.py test apps.accounts.tests -v 2
"""
import time
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model

User = get_user_model()

# ─────────────────────────────────────────────────────────────────────────────
#  Helpers
# ─────────────────────────────────────────────────────────────────────────────
def create_user(
    username="testuser",
    email="test@example.com",
    password="SecurePass123!",
    first_name="Test",
    last_name="User",
    **kwargs,
):
    return User.objects.create_user(
        username=username,
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name,
        **kwargs,
    )


# ─────────────────────────────────────────────────────────────────────────────
#  REGISTER  (/api/v1/auth/register/)
# ─────────────────────────────────────────────────────────────────────────────
class RegisterViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("register")
        self.valid_payload = {
            "username": "newuser",
            "email": "newuser@example.com",
            "first_name": "New",
            "last_name": "User",
            "phone": "01012345678",
            "password": "StrongPass123!",
            "password2": "StrongPass123!",
        }

    # ── Happy-path ────────────────────────────────────────────────────────────
    def test_register_success_returns_201(self):
        res = self.client.post(self.url, self.valid_payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

    def test_register_response_contains_tokens(self):
        res = self.client.post(self.url, self.valid_payload, format="json")
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_register_response_contains_user(self):
        res = self.client.post(self.url, self.valid_payload, format="json")
        self.assertIn("user", res.data)
        self.assertEqual(res.data["user"]["username"], "newuser")
        self.assertEqual(res.data["user"]["email"], "newuser@example.com")

    def test_register_creates_user_in_db(self):
        self.client.post(self.url, self.valid_payload, format="json")
        self.assertTrue(User.objects.filter(username="newuser").exists())

    def test_register_user_is_not_staff_by_default(self):
        res = self.client.post(self.url, self.valid_payload, format="json")
        self.assertFalse(res.data["user"]["is_staff"])

    def test_register_access_token_is_non_empty_string(self):
        res = self.client.post(self.url, self.valid_payload, format="json")
        self.assertIsInstance(res.data["access"], str)
        self.assertGreater(len(res.data["access"]), 20)

    # ── Validation errors ─────────────────────────────────────────────────────
    def test_register_missing_password_returns_400(self):
        payload = {**self.valid_payload}
        del payload["password"]
        del payload["password2"]
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_mismatched_passwords_returns_400(self):
        payload = {**self.valid_payload, "password2": "DifferentPass!"}
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", res.data)

    def test_register_weak_password_returns_400(self):
        payload = {**self.valid_payload, "password": "123", "password2": "123"}
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_duplicate_username_returns_400(self):
        create_user(username="newuser")
        res = self.client.post(self.url, self.valid_payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", res.data)

    def test_register_missing_username_returns_400(self):
        payload = {**self.valid_payload}
        del payload["username"]
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_missing_email_returns_400(self):
        payload = {**self.valid_payload}
        del payload["email"]
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_invalid_email_returns_400(self):
        payload = {**self.valid_payload, "email": "not-an-email"}
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_empty_body_returns_400(self):
        res = self.client.post(self.url, {}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_get_method_not_allowed(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


# ─────────────────────────────────────────────────────────────────────────────
#  LOGIN  (/api/v1/auth/login/)
# ─────────────────────────────────────────────────────────────────────────────
class LoginViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("login")
        self.user = create_user()

    # ── Happy-path ────────────────────────────────────────────────────────────
    def test_login_valid_credentials_returns_200(self):
        res = self.client.post(
            self.url,
            {"username": "testuser", "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_login_response_contains_access_and_refresh_tokens(self):
        res = self.client.post(
            self.url,
            {"username": "testuser", "password": "SecurePass123!"},
            format="json",
        )
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)

    def test_login_response_contains_user_object(self):
        res = self.client.post(
            self.url,
            {"username": "testuser", "password": "SecurePass123!"},
            format="json",
        )
        self.assertIn("user", res.data)
        self.assertEqual(res.data["user"]["username"], "testuser")

    def test_login_access_token_is_valid_jwt(self):
        res = self.client.post(
            self.url,
            {"username": "testuser", "password": "SecurePass123!"},
            format="json",
        )
        token = res.data["access"]
        # JWT has 3 base64 parts separated by dots
        self.assertEqual(len(token.split(".")), 3)

    # ── Negative cases ────────────────────────────────────────────────────────
    def test_login_wrong_password_returns_401(self):
        res = self.client.post(
            self.url,
            {"username": "testuser", "password": "WrongPassword!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_nonexistent_user_returns_401(self):
        res = self.client.post(
            self.url,
            {"username": "ghost_user_xyz", "password": "AnyPassword!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_login_empty_username_returns_400(self):
        res = self.client.post(
            self.url,
            {"username": "", "password": "SecurePass123!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_empty_password_returns_400(self):
        res = self.client.post(
            self.url,
            {"username": "testuser", "password": ""},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_empty_body_returns_400(self):
        res = self.client.post(self.url, {}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_missing_username_returns_400(self):
        res = self.client.post(
            self.url, {"password": "SecurePass123!"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_missing_password_returns_400(self):
        res = self.client.post(
            self.url, {"username": "testuser"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_wrong_credentials_error_message_exists(self):
        res = self.client.post(
            self.url,
            {"username": "testuser", "password": "BadPass!"},
            format="json",
        )
        self.assertIn("detail", res.data)

    def test_login_get_method_not_allowed(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


# ─────────────────────────────────────────────────────────────────────────────
#  LOGOUT  (/api/v1/auth/logout/)
# ─────────────────────────────────────────────────────────────────────────────
class LogoutViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("logout")
        self.user = create_user()
        self.refresh = RefreshToken.for_user(self.user)
        self.access = str(self.refresh.access_token)

    def test_logout_with_valid_refresh_token_returns_200(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.post(
            self.url, {"refresh": str(self.refresh)}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_logout_blacklists_refresh_token(self):
        """After logout the old refresh token must be blacklisted."""
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        refresh_str = str(self.refresh)
        self.client.post(self.url, {"refresh": refresh_str}, format="json")

        # Trying to refresh with the blacklisted token should fail
        refresh_url = reverse("token_refresh")
        res = self.client.post(
            refresh_url, {"refresh": refresh_str}, format="json"
        )
        self.assertIn(res.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_400_BAD_REQUEST])

    def test_logout_without_auth_returns_401(self):
        res = self.client.post(
            self.url, {"refresh": str(self.refresh)}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_logout_with_invalid_refresh_token_returns_400(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.post(
            self.url, {"refresh": "invalid.token.here"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_logout_with_missing_refresh_returns_400(self):
        """
        BUG: Frontend currently sends {} (empty body) – no refresh token.
        This test documents the expected behaviour: missing refresh → 400.
        """
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.post(self.url, {}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────────────────────
#  ME  (/api/v1/auth/me/)
# ─────────────────────────────────────────────────────────────────────────────
class MeViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("me")
        self.user = create_user(phone="01099998888", address="Cairo")
        refresh = RefreshToken.for_user(self.user)
        self.access = str(refresh.access_token)

    # ── GET ───────────────────────────────────────────────────────────────────
    def test_me_with_valid_token_returns_200(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_me_returns_correct_user_data(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.get(self.url)
        self.assertEqual(res.data["username"], self.user.username)
        self.assertEqual(res.data["email"], self.user.email)
        self.assertEqual(res.data["phone"], "01099998888")

    def test_me_without_token_returns_401(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_with_invalid_token_returns_401(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer fake.token.here")
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_does_not_expose_password(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.get(self.url)
        self.assertNotIn("password", res.data)

    # ── PATCH (profile update) ────────────────────────────────────────────────
    def test_me_patch_updates_phone(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.patch(self.url, {"phone": "01011112222"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.phone, "01011112222")

    def test_me_patch_updates_first_name(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.patch(self.url, {"first_name": "Updated"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.first_name, "Updated")

    def test_me_patch_without_auth_returns_401(self):
        res = self.client.patch(self.url, {"phone": "00000"}, format="json")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_me_cannot_change_is_staff_via_patch(self):
        """Users must not be able to self-promote."""
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        self.client.patch(self.url, {"is_staff": True}, format="json")
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_staff)


# ─────────────────────────────────────────────────────────────────────────────
#  TOKEN REFRESH  (/api/v1/auth/token/refresh/)
# ─────────────────────────────────────────────────────────────────────────────
class TokenRefreshTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("token_refresh")
        self.user = create_user()
        self.refresh = RefreshToken.for_user(self.user)

    def test_token_refresh_returns_new_access_token(self):
        res = self.client.post(
            self.url, {"refresh": str(self.refresh)}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn("access", res.data)

    def test_token_refresh_rotates_refresh_token(self):
        """ROTATE_REFRESH_TOKENS=True means a new refresh token is issued."""
        res = self.client.post(
            self.url, {"refresh": str(self.refresh)}, format="json"
        )
        self.assertIn("refresh", res.data)
        self.assertNotEqual(res.data["refresh"], str(self.refresh))

    def test_token_refresh_old_token_is_blacklisted_after_rotation(self):
        old_refresh = str(self.refresh)
        self.client.post(self.url, {"refresh": old_refresh}, format="json")
        res2 = self.client.post(self.url, {"refresh": old_refresh}, format="json")
        self.assertIn(res2.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_400_BAD_REQUEST])

    def test_token_refresh_with_invalid_token_returns_401(self):
        res = self.client.post(
            self.url, {"refresh": "not.a.real.token"}, format="json"
        )
        self.assertIn(res.status_code, [status.HTTP_401_UNAUTHORIZED, status.HTTP_400_BAD_REQUEST])

    def test_token_refresh_with_empty_token_returns_400(self):
        res = self.client.post(self.url, {"refresh": ""}, format="json")
        self.assertIn(res.status_code, [status.HTTP_400_BAD_REQUEST, status.HTTP_401_UNAUTHORIZED])

    def test_token_refresh_with_missing_token_returns_400(self):
        res = self.client.post(self.url, {}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────────────────────
#  ADMIN: CUSTOMER LIST  (/api/v1/admin/customers/)
# ─────────────────────────────────────────────────────────────────────────────
class CustomerListViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.url = reverse("admin-customers")
        self.admin = create_user(
            username="adminuser", email="admin@example.com", is_staff=True
        )
        self.admin.is_staff = True
        self.admin.save()
        self.regular = create_user(username="regular", email="regular@example.com")
        refresh = RefreshToken.for_user(self.admin)
        self.admin_token = str(refresh.access_token)
        refresh2 = RefreshToken.for_user(self.regular)
        self.user_token = str(refresh2.access_token)

    def test_admin_can_list_customers(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.admin_token}")
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_non_admin_cannot_list_customers(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.user_token}")
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_cannot_list_customers(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)


# ─────────────────────────────────────────────────────────────────────────────
#  PERFORMANCE TESTS
# ─────────────────────────────────────────────────────────────────────────────
class AuthPerformanceTests(TestCase):
    """
    Basic latency checks.
    Thresholds (in seconds) are generous for a dev SQLite-backed server;
    tighten in staging/production.
    """

    LOGIN_THRESHOLD   = 3.0   # PBKDF2 hashing is intentionally slow
    REGISTER_THRESHOLD = 3.0
    ME_THRESHOLD      = 0.5   # Simple DB lookup – should be fast

    def setUp(self):
        self.client = APIClient()
        self.user = create_user()
        refresh = RefreshToken.for_user(self.user)
        self.access = str(refresh.access_token)

    def _time(self, fn):
        start = time.perf_counter()
        result = fn()
        elapsed = time.perf_counter() - start
        return elapsed, result

    def test_login_responds_within_threshold(self):
        elapsed, res = self._time(
            lambda: self.client.post(
                reverse("login"),
                {"username": "testuser", "password": "SecurePass123!"},
                format="json",
            )
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertLess(
            elapsed,
            self.LOGIN_THRESHOLD,
            f"Login took {elapsed:.3f}s — exceeds {self.LOGIN_THRESHOLD}s threshold",
        )

    def test_login_invalid_responds_within_threshold(self):
        elapsed, res = self._time(
            lambda: self.client.post(
                reverse("login"),
                {"username": "testuser", "password": "WrongPass!"},
                format="json",
            )
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertLess(elapsed, self.LOGIN_THRESHOLD)

    def test_register_responds_within_threshold(self):
        elapsed, res = self._time(
            lambda: self.client.post(
                reverse("register"),
                {
                    "username": "perf_new_user",
                    "email": "perf@example.com",
                    "first_name": "Perf",
                    "last_name": "User",
                    "phone": "01012345678",
                    "password": "PerfTest123!",
                    "password2": "PerfTest123!",
                },
                format="json",
            )
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertLess(
            elapsed,
            self.REGISTER_THRESHOLD,
            f"Register took {elapsed:.3f}s — exceeds {self.REGISTER_THRESHOLD}s threshold",
        )

    def test_me_endpoint_responds_within_threshold(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        elapsed, res = self._time(lambda: self.client.get(reverse("me")))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertLess(
            elapsed,
            self.ME_THRESHOLD,
            f"/auth/me/ took {elapsed:.3f}s — exceeds {self.ME_THRESHOLD}s threshold",
        )

    def test_me_returns_correct_fields(self):
        """Regression: confirm all required user fields are returned."""
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")
        res = self.client.get(reverse("me"))
        required_fields = {
            "id", "username", "email", "first_name", "last_name",
            "phone", "address", "is_business_customer", "avatar", "is_staff",
        }
        for field in required_fields:
            self.assertIn(field, res.data, f"Missing field: {field}")
