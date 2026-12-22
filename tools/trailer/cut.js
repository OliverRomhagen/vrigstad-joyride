// The cut capture.js and encode.js render: the teaser's (shots.js), or with CUT=release the release trailer's (release-shots.js).
// Each exports its shots in order, `spare` shots, `out` (the file name in media/), `gif` (the README gif's moments, or none)
// and `still` (whether to write the wiki's still from it).
module.exports = process.env.CUT === 'release' ? require('./release-shots') : require('./shots');
