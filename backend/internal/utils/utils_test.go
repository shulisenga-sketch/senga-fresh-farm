package utils

import (
	"net/http/httptest"
	"regexp"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestNormalizeTanzanianPhone(t *testing.T) {
	cases := []struct {
		input string
		want  string
		ok    bool
	}{
		{"+255 784 803 072", "255784803072", true},
		{"0784 803 072", "255784803072", true},
		{"784803072", "255784803072", true},
		{"255784803072", "255784803072", true},
		{"  0712-345-678  ", "255712345678", true},
		{"", "", false},
		{"12345", "", false},
		{"+254 700 000 000", "", false},
		{"abcdefghij", "", false},
	}
	for _, tc := range cases {
		t.Run(tc.input, func(t *testing.T) {
			got, err := NormalizeTanzanianPhone(tc.input)
			if tc.ok {
				if err != nil {
					t.Fatalf("unexpected error: %v", err)
				}
				if got != tc.want {
					t.Fatalf("NormalizeTanzanianPhone(%q) = %q, want %q", tc.input, got, tc.want)
				}
			} else if err == nil {
				t.Fatalf("NormalizeTanzanianPhone(%q) unexpectedly succeeded: %q", tc.input, got)
			}
		})
	}
}

func TestFormatPhone(t *testing.T) {
	if got := FormatPhone("255784803072"); got != "+255784803072" {
		t.Fatalf("FormatPhone = %q, want +255784803072", got)
	}
	if got := FormatPhone("+255784803072"); got != "+255784803072" {
		t.Fatalf("FormatPhone with prefix = %q, want +255784803072", got)
	}
}

func TestSlugify(t *testing.T) {
	cases := map[string]string{
		"Fresh Tomatoes":        "fresh-tomatoes",
		"  Maize & Beans!  ":    "maize-beans",
		"Cattle -- Goats":       "cattle-goats",
		"":                      "",
		"Nyanya Safi za Dodoma": "nyanya-safi-za-dodoma",
	}
	for input, want := range cases {
		if got := Slugify(input); got != want {
			t.Fatalf("Slugify(%q) = %q, want %q", input, got, want)
		}
	}
}

func TestGenerateOrderReference(t *testing.T) {
	pattern := regexp.MustCompile(`^SFF-\d{8}-[A-HJ-NP-Z2-9]{6}$`)
	seen := map[string]bool{}
	for i := 0; i < 40; i++ {
		ref := GenerateOrderReference()
		if !pattern.MatchString(ref) {
			t.Fatalf("reference %q does not match the expected format", ref)
		}
		if seen[ref] {
			t.Fatalf("duplicate reference generated: %q", ref)
		}
		seen[ref] = true
	}
}

func fakeContext(page, perPage string) *gin.Context {
	gin.SetMode(gin.TestMode)
	c, _ := gin.CreateTestContext(httptest.NewRecorder())
	c.Request = httptest.NewRequest("GET", "/?page="+page+"&per_page="+perPage, nil)
	return c
}

func TestParsePaginationBounds(t *testing.T) {
	if page, perPage := ParsePagination(fakeContext("0", "500")); page != 1 || perPage != 100 {
		t.Fatalf("pagination = %d/%d, want 1/100", page, perPage)
	}
	if page, perPage := ParsePagination(fakeContext("3", "24")); page != 3 || perPage != 24 {
		t.Fatalf("pagination = %d/%d, want 3/24", page, perPage)
	}
}
