const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert').strict;

module.exports = function checkPortraitAssets(base, root) {
 for(const urls of Object.values(base.PORTRAITS))for(const url of urls){
 assert.ok(url.startsWith('./assets/portraits/'),`portrait path should be relative: ${url}`);
 const file=path.resolve(root,url);
 assert.ok(file.startsWith(path.resolve(root,'assets','portraits')+path.sep),`portrait path should stay in the asset directory: ${url}`);
 const bytes=fs.readFileSync(file);
 if(url.endsWith('.png'))assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10],`invalid PNG: ${url}`);
 else if(url.endsWith('.webp'))assert.equal(bytes.toString('ascii',8,12),'WEBP',`invalid WebP: ${url}`);
 else assert.fail(`unsupported portrait file type: ${url}`);
}
};
