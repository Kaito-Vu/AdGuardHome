package home

import (
	"io"
	"net/http"
	"strings"

	"github.com/AdguardTeam/golibs/httphdr"
	"github.com/AdguardTeam/golibs/ioutil"
	"github.com/c2h5oh/datasize"
)

const (
	// defaultReqBodySzLim is the default maximum request body size.
	defaultReqBodySzLim datasize.ByteSize = 64 * datasize.KB

	// largerReqBodySzLim is the maximum request body size for APIs expecting
	// larger requests.
	largerReqBodySzLim datasize.ByteSize = 4 * datasize.MB

	// filterUploadReqBodySzLim is the maximum request body size for uploading
	// a filter-list file directly.  Filter lists can be tens of megabytes in
	// size, so this needs to be considerably larger than largerReqBodySzLim.
	filterUploadReqBodySzLim datasize.ByteSize = 64 * datasize.MB
)

// reqBodySizeLimit returns the body size limit that should be used for r.
// These are exceptions for poorly designed current APIs as well as APIs that
// are designed to expect large files and requests.  Remove once the new,
// better APIs are up.
//
// See https://github.com/AdguardTeam/AdGuardHome/issues/2666 and
// https://github.com/AdguardTeam/AdGuardHome/issues/2675.
func reqBodySizeLimit(r *http.Request) (lim datasize.ByteSize) {
	if r.Method != http.MethodPost {
		return defaultReqBodySzLim
	}

	switch r.URL.Path {
	case "/control/access/set", "/control/filtering/set_rules":
		return largerReqBodySzLim
	case "/control/filtering/add_file":
		return filterUploadReqBodySzLim
	default:
		return defaultReqBodySzLim
	}
}

// limitRequestBody wraps underlying handler h, making it's request's body Read
// method limited.
func limitRequestBody(h http.Handler) (limited http.Handler) {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		reader := ioutil.LimitReader(r.Body, reqBodySizeLimit(r).Bytes())

		// HTTP handlers aren't supposed to call r.Body.Close(), so just
		// replace the body in a clone.
		rr := r.Clone(r.Context())
		rr.Body = io.NopCloser(reader)

		h.ServeHTTP(w, rr)
	})
}

// noCacheHeaders is a middleware that sets the headers preventing caching of
// the dynamic API responses.  h must not be nil.
func noCacheHeaders(h http.Handler) (wrapped http.Handler) {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := r.URL.Path

		if strings.HasPrefix(p, "/control/") || strings.HasPrefix(p, "/apple/") {
			hdr := w.Header()
			hdr.Set(httphdr.CacheControl, "no-store, no-cache, must-revalidate, proxy-revalidate")
			hdr.Set(httphdr.Pragma, "no-cache")
			hdr.Set(httphdr.Expires, "0")
		}

		h.ServeHTTP(w, r)
	})
}
