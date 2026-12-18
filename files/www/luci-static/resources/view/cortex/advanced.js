'use strict';
'require view';
'require dom';

/*
 * Advanced (LuCI): the classic LuCI interface, framed inside the Cortex UI.
 * Session cookies are shared (same origin), so no second login is needed.
 */
return view.extend({
	render: function() {
		var frame = E('iframe', {
			'src': '/cgi-bin/luci/',
			'title': 'LuCI',
			'style': 'display:block;width:100%;height:calc(100vh - 118px);border:1px solid rgba(255,255,255,.14);border-radius:14px;background:#fff'
		});

		var bar = E('div', {
			'style': 'height:44px;display:flex;align-items:center;gap:14px;padding:0 16px;' +
				'background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);' +
				'border-radius:14px;margin-bottom:10px'
		}, [
			E('a', { 'href': '/cgi-bin/luci/', 'target': '_blank', 'rel': 'noopener',
				'style': 'color:#9fb4ff;text-decoration:none;font-size:13px' }, [ 'Open full window ↗' ]),
			E('span', { 'style': 'color:rgba(245,247,255,.6);font-size:13px' },
				[ 'Advanced - the full LuCI interface (all OpenWrt options) loading below…' ])
		]);

		return E('div', { 'class': 'cortex-advanced', 'style': 'padding:4px 2px' }, [ bar, frame ]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});

