# Third-party notices

`public/vendor/jszip-3.10.1.min.js` is the unmodified standalone browser build of JSZip 3.10.1, copied from the installed runtime package. It embeds its runtime dependencies so the project can build without fetching unavailable transitive tarballs. JSZip is used under its MIT license; the supplied license is in `public/vendor/JSZip-LICENSE.markdown`. The browser build contains the upstream dependency/license banner.

Upstream project: https://github.com/Stuk/jszip. Version: 3.10.1. When updating, replace the browser build and license together, review security changes, and run the ZIP import tests. This is a deliberate vendored dependency, not an npm package fetched at page load.
