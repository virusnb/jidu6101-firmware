'use strict';
'require view';
'require rpc';
'require ui';
'require uci';
'require fs';
'require network';

var callReboot = rpc.declare({ object: 'system', method: 'reboot', expect: { result: 0 } });

function prog(v, m) {
	return E('div', { 'class': 'cbi-progressbar', 'title': '%s / %s'.format(v, m) },
		E('div', { 'style': 'width:%d%%'.format(Math.min(100, Math.floor(100 * v / (m || 100)))) }));
}

return view.extend({
	load: function() {
		return Promise.all([
			uci.load(['wireless', 'network', 'dhcp', 'system', 'luci', 'firewall']),
			network.getWANNetworks(),
			network.getWANNetworks6(),
			fs.read('/tmp/dhcp.leases').catch(function() { return '' }),
			L.resolveDefault(fs.read('/proc/uptime'), ''),
			L.resolveDefault(fs.read('/proc/loadavg'), '')
		]);
	},

	handleWifiApply: function(radio, iface, ev) {
		var ssid = document.getElementById('g-ssid-' + radio).value;
		var pass = document.getElementById('g-pass-' + radio).value;
		var ch = document.getElementById('g-ch-' + radio).value;
		var ht = document.getElementById('g-ht-' + radio).value;
		var enc = document.getElementById('g-enc-' + radio).value;

		if (pass && pass.length < 8) {
			ui.addNotification(null, E('p', _('Wi-Fi password must be at least 8 characters.')), 'error');
			return;
		}

		uci.set('wireless', 'default_' + radio, 'ssid', ssid);
		if (pass) uci.set('wireless', 'default_' + radio, 'key', pass);
		uci.set('wireless', 'default_' + radio, 'encryption', enc);
		uci.set('wireless', radio, 'channel', ch);
		uci.set('wireless', radio, 'htmode', ht);
		uci.set('wireless', 'default_' + radio, 'disabled', '0');
		uci.set('wireless', radio, 'disabled', '0');

		return ui.changes.apply(false).then(function() {
			ui.addNotification(null, E('p', _('Wi-Fi settings applied.')), 'info');
			window.setTimeout(function() { location.reload(); }, 1500);
		}).catch(function(e) { ui.addNotification(null, E('p', e.message), 'error'); });
	},

	handleLanApply: function(ev) {
		var ip = document.getElementById('g-lanip').value;
		var nm = document.getElementById('g-lanmask').value;
		var st = document.getElementById('g-dhcpstart').value;
		var lm = document.getElementById('g-dhcplimit').value;

		if (ip) uci.set('network', 'lan', 'ipaddr', ip);
		if (nm) uci.set('network', 'lan', 'netmask', nm);
		if (st) uci.set('dhcp', 'lan', 'start', st);
		if (lm) uci.set('dhcp', 'lan', 'limit', lm);
		uci.set('dhcp', 'lan', 'ignore', '0');

		return ui.changes.apply(false).then(function() {
			ui.addNotification(null, E('p', _('LAN settings applied. Your device may get a new address.')), 'info');
			window.setTimeout(function() { location.reload(); }, 2500);
		}).catch(function(e) { ui.addNotification(null, E('p', e.message), 'error'); });
	},

	handleReboot: function(ev) {
		return callReboot().then(function() {
			ui.showModal(_('RebootingÔÇª'), E('p', { 'class': 'spinning' }, _('Waiting for deviceÔÇª')));
			L.ui.awaitReconnect();
		});
	},

	render: function(data) {
		var wan = data[1] && data[1][0] || null;
		var leasesTxt = data[3] || '';
		var leases = leasesTxt ? leasesTxt.trim().split('\n').filter(function(l) { return l.trim(); }) : [];
		var uptime = parseInt((data[4] || '0').trim().split('.')[0], 10) || 0;
		var load = (data[5] || '').trim() || '0.00';

		var wanStat = wan ? wan.getI18n() : _('Not connected');
		var wanIp = wan ? (wan.getIPv4Addrs() || [])[0] : null;

		var r0ssid = uci.get('wireless', 'default_radio0', 'ssid') || '';
		var r0ch = uci.get('wireless', 'radio0', 'channel') || '11';
		var r0ht = uci.get('wireless', 'radio0', 'htmode') || 'HE20';
		var r0enc = uci.get('wireless', 'default_radio0', 'encryption') || 'psk2';
		var r0key = uci.get('wireless', 'default_radio0', 'key') || '';
		var r1ssid = uci.get('wireless', 'default_radio1', 'ssid') || '';
		var r1ch = uci.get('wireless', 'radio1', 'channel') || '36';
		var r1ht = uci.get('wireless', 'radio1', 'htmode') || 'HE80';
		var r1enc = uci.get('wireless', 'default_radio1', 'encryption') || 'psk2';
		var r1key = uci.get('wireless', 'default_radio1', 'key') || '';

		var lanip = uci.get('network', 'lan', 'ipaddr') || '192.168.1.1';
		var lanmask = uci.get('network', 'lan', 'netmask') || '255.255.255.0';
		var dstart = uci.get('dhcp', 'lan', 'start') || '100';
		var dlimit = uci.get('dhcp', 'lan', 'limit') || '150';
		var hn = uci.get('system', '@system[0]', 'hostname') || 'JIDU6101';

		var d = Math.floor(uptime / 86400), h = Math.floor(uptime % 86400 / 3600), m = Math.floor(uptime % 3600 / 60);
		var upStr = d ? '%dd %dh'.format(d, h) : h ? '%dh %dm'.format(h, m) : '%dm'.format(m);

		var chOpts24 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
		var chOpts5 = [36, 40, 44, 48, 149, 153, 157, 161];

		function optList(list, sel) {
			return list.map(function(v) {
				return E('option', { value: String(v), selected: (String(v) === String(sel)) ? 'selected' : null }, [String(v)]);
			});
		}

		function wifiCard(title, radio, ssid, key, enc, ch, ht, chList, width) {
			return E('div', { 'class': 'glass-card' }, [
				E('h3', {}, [title]),
				E('div', { 'class': 'glass-form' }, [
					E('div', { 'class': 'glass-row' }, [
						E('label', {}, _('Wi-Fi Name (SSID)')),
						E('input', { 'type': 'text', 'id': 'g-ssid-' + radio, 'value': ssid, 'maxlength': 32 })
					]),
					E('div', { 'class': 'glass-row' }, [
						E('label', {}, _('Wi-Fi Password (min 8 chars)')),
						E('input', { 'type': 'text', 'id': 'g-pass-' + radio, 'value': key, 'placeholder': 'unchanged', 'maxlength': 63 })
					]),
					E('div', { 'class': 'glass-row3' }, [
						E('div', {}, [E('label', {}, _('Channel')), E('select', { 'id': 'g-ch-' + radio }, optList(chList, ch))]),
						E('div', {}, [E('label', {}, _('Mode')), E('select', { 'id': 'g-ht-' + radio, disabled: radio === 'radio0' ? 'disabled' : null },
							[ E('option', { value: 'HE20', selected: ht === 'HE20' ? 'selected' : null }, ['20 MHz']),
							  radio === 'radio1' ? E('option', { value: 'HE80', selected: ht === 'HE80' ? 'selected' : null }, ['80 MHz']) : E('span') ]
						)]),
						E('div', {}, [E('label', {}, _('Security')), E('select', { 'id': 'g-enc-' + radio }, [
							E('option', { value: 'psk2', selected: enc === 'psk2' ? 'selected' : null }, ['WPA2 (PSK)']),
							E('option', { value: 'sae-mixed', selected: enc === 'sae-mixed' ? 'selected' : null }, ['WPA2/WPA3'])
						])])
					]),
					E('div', { 'class': 'glass-actions' }, [
						E('button', { 'class': 'cbi-button cbi-button-action important', 'click': ui.createHandlerFn(this, 'handleWifiApply', [radio, iface]) }, [ _('Apply Wi-Fi') ])
					])
				])
			]);
		}

		return E('div', { 'class': 'glass-easy' }, [
			E('h2', {}, [ _('Easy Mode') ]),
			E('p', { 'class': 'glass-sub' }, _('The simple way to manage your router. Advanced options are in the menu.')),

			E('div', { 'class': 'glass-tiles' }, [
				E('div', { 'class': 'glass-tile glass-big' }, [
					E('div', { 'class': 'glass-k' }, _('Internet')),
					E('div', { 'class': 'glass-v' }, wanIp ? [wanStat, E('br'), wanIp] : [wanStat]),
					E('div', { 'class': 'glass-hint' }, _('Uplink from your main router (DHCP)'))
				]),
				E('div', { 'class': 'glass-tile' }, [
					E('div', { 'class': 'glass-k' }, _('LAN Address')),
					E('div', { 'class': 'glass-v' }, lanip + '/' + lanmask),
					E('div', { 'class': 'glass-hint' }, 'DHCP pool ' + dstart + ' ÔÇô ' + (parseInt(dstart) + parseInt(dlimit) - 1))
				]),
				E('div', { 'class': 'glass-tile' }, [
					E('div', { 'class': 'glass-k' }, _('Uptime')),
					E('div', { 'class': 'glass-v' }, upStr),
					E('div', { 'class': 'glass-hint' }, 'load ' + load)
				]),
				E('div', { 'class': 'glass-tile' }, [
					E('div', { 'class': 'glass-k' }, _('DHCP Leases')),
					E('div', { 'class': 'glass-v' }, String(leases.length)),
					E('div', { 'class': 'glass-hint' }, _('connected devices'))
				])
			]),

			wifiCard.call(this, _('2.4 GHz Wi-Fi'), 'radio0', r0ssid, r0key, r0enc, r0ch, r0ht, chOpts24),
			wifiCard.call(this, _('5 GHz Wi-Fi'), 'radio1', r1ssid, r1key, r1enc, r1ch, r1ht, chOpts5),

			E('div', { 'class': 'glass-card' }, [
				E('h3', {}, [ _('LAN & DHCP') ]),
				E('div', { 'class': 'glass-form' }, [
					E('div', { 'class': 'glass-row3' }, [
						E('div', {}, [E('label', {}, _('Router IP Address')), E('input', { 'type': 'text', 'id': 'g-lanip', 'value': lanip })]),
						E('div', {}, [E('label', {}, _('Subnet Mask')), E('input', { 'type': 'text', 'id': 'g-lanmask', 'value': lanmask })])
					]),
					E('div', { 'class': 'glass-row3' }, [
						E('div', {}, [E('label', {}, _('DHCP Start')), E('input', { 'type': 'text', 'id': 'g-dhcpstart', 'value': dstart })]),
						E('div', {}, [E('label', {}, _('DHCP Count')), E('input', { 'type': 'text', 'id': 'g-dhcplimit', 'value': dlimit })])
					])
				]),
				E('div', { 'class': 'glass-actions' }, [
					E('button', { 'class': 'cbi-button cbi-button-action important', 'click': ui.createHandlerFn(this, 'handleLanApply') }, [ _('Apply LAN') ])
				])
			]),

			E('div', { 'class': 'glass-card' }, [
				E('h3', {}, [ _('Administration') ]),
				E('div', { 'class': 'glass-form' }, [
					E('div', { 'class': 'glass-row' }, [
						E('label', {}, _('Router Name')),
						E('input', { 'type': 'text', 'id': 'g-host', 'value': hn })
					])
				]),
				E('div', { 'class': 'glass-actions' }, [
					E('button', { 'class': 'cbi-button', 'click': ui.createHandlerFn(this, function() {
						var hn = document.getElementById('g-host').value;
						if (hn) { uci.set('system', '@system[0]', 'hostname', hn); uci.commit('system');
							ui.addNotification(null, E('p', _('Hostname saved.')), 'info'); }
					}) }, [ _('Save Name') ]),
					E('a', { 'class': 'cbi-button glass-linkbtn', 'href': '/cgi-bin/luci/admin/system/password' }, [ _('Set Admin Password') ]),
					E('button', { 'class': 'cbi-button cbi-button-negative', 'click': ui.createHandlerFn(this, 'handleReboot') }, [ _('Reboot') ])
				])
			]),

			E('div', { 'class': 'glass-card' }, [
				E('h3', {}, [ _('Connected Devices') ]),
				leases.length ? E('table', { 'class': 'table' }, [
					E('tr', {}, [E('th', {}, [_('Hostname')]), E('th', {}, [_('IP')]), E('th', {}, [_('MAC')])]),
					leases.map(function(l) {
						var f = l.split(' ');
						return E('tr', {}, [E('td', {}, f[3] || '-'), E('td', {}, f[2] || '-'), E('td', {}, f[1] || '-')]);
					})
				]) : E('div', { 'class': 'glass-hint' }, _('No devices have requested an address yet.'))
			])
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
