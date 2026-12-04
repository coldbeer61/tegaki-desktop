### tegaki.js-desktop

Notes on tablet support:
- Pen pressure works on Linux with google chrome. But doesn't work with firefox
- Firefox users on Windows need to set `dom.w3c_pointer_events.dispatch_by_pointer_messages` to `true` in `about:config` to fix scrolling issues and enable pressure support  

#### Usage

The exe is a self-contained program and its ready to use

for any clarification visit the original repo at: https://github.com/desuwa/tegaki 

#### Building

Pre-built releases are [here](https://github.com/desuwa/tegaki/releases).  

To build from source yourself:  
`rake concat` will concatenate JS source files to produce *tegaki.js*  
`rake minify:js` will compress *tegaki.js* to produce *tegaki.min.js*


The `TEGAKI_LANG` environment variable controls which translation file will be used during concatenation:  
`rake concat TEGAKI_LANG=xx` would use strings from `js/strings/xx.js`

To build without replay support:  
`rake concat TEGAKI_NO_REPLAY=1`
