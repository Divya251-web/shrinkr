# Shrinkr

A URL shortener with a real backend.

## Features
- Shorten a long link, with an optional custom code
- Short links redirect to the original and count clicks
- List of the links created in your browser

## Built with
Node.js, Express, MongoDB, HTML, CSS and JavaScript.

## Run locally
    npm install
    MONGODB_URI="your-connection-string" npm start

(Windows PowerShell: `$env:MONGODB_URI="your-connection-string"; npm start`)

## Limitations
There are no user accounts or rate limiting. Clearing browser data loses your link list, though the links still work.

## Credits
Built for the Ascent Labs Web Development Internship (Level 2, Task 4), with help from AI (Claude).
