package services

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

func testAuthService() *AuthService {
	return &AuthService{secret: []byte("test-secret-with-enough-entropy"), expiresIn: time.Hour}
}

func signedToken(t *testing.T, secret string, claims Claims) string {
	t.Helper()
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(secret))
	if err != nil {
		t.Fatalf("could not sign token: %v", err)
	}
	return token
}

func validClaims(expiresAt time.Time) Claims {
	return Claims{
		UserID: 7,
		Role:   "admin",
		Email:  "admin@example.com",
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   "7",
			IssuedAt:  jwt.NewNumericDate(time.Now().Add(-time.Minute)),
			ExpiresAt: jwt.NewNumericDate(expiresAt),
			Issuer:    "senga-fresh-farm",
		},
	}
}

func TestParseTokenAcceptsValidToken(t *testing.T) {
	auth := testAuthService()
	token := signedToken(t, string(auth.secret), validClaims(time.Now().Add(time.Hour)))
	claims, err := auth.ParseToken(token)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if claims.UserID != 7 || claims.Role != "admin" || claims.Email != "admin@example.com" {
		t.Fatalf("unexpected claims: %+v", claims)
	}
}

func TestParseTokenRejectsInvalidTokens(t *testing.T) {
	auth := testAuthService()

	expired := signedToken(t, string(auth.secret), validClaims(time.Now().Add(-time.Minute)))
	if _, err := auth.ParseToken(expired); err == nil {
		t.Fatal("expected expired token to be rejected")
	}

	wrongSecret := signedToken(t, "a-different-secret", validClaims(time.Now().Add(time.Hour)))
	if _, err := auth.ParseToken(wrongSecret); err == nil {
		t.Fatal("expected token signed with a different secret to be rejected")
	}

	wrongIssuerClaims := validClaims(time.Now().Add(time.Hour))
	wrongIssuerClaims.Issuer = "another-service"
	wrongIssuer := signedToken(t, string(auth.secret), wrongIssuerClaims)
	if _, err := auth.ParseToken(wrongIssuer); err == nil {
		t.Fatal("expected token with a different issuer to be rejected")
	}

	if _, err := auth.ParseToken("not-a-token"); err == nil {
		t.Fatal("expected malformed token to be rejected")
	}
	if _, err := auth.ParseToken(""); err == nil {
		t.Fatal("expected empty token to be rejected")
	}
}

func TestParseTokenRequiresExpiry(t *testing.T) {
	auth := testAuthService()
	claims := validClaims(time.Now().Add(time.Hour))
	claims.ExpiresAt = nil
	token := signedToken(t, string(auth.secret), claims)
	if _, err := auth.ParseToken(token); err == nil {
		t.Fatal("expected token without expiry to be rejected")
	}
}
