(() => {
  'use strict';
  const config = window.WEDDING_CONFIG || {};
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  const KEYS = { wishes: 'xuhuakang-wedding:wishes:v1', rsvp: 'xuhuakang-wedding:rsvp:v1' };
  const groom = String(config.groomName || '徐华康').trim();
  const partner = String(config.partnerName || '').trim();
  const couple = partner ? `${groom}与${partner}` : groom;
  const weddingTitle = `${couple}的婚礼`;
  const fullDate = config.startsAt ? new Date(config.startsAt) : null;
  const validDate = fullDate && Number.isFinite(fullDate.getTime());
  const venue = String(config.venueName || '').trim();
  const address = String(config.venueAddress || '').trim();
  const fmt = (date, options) => new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', ...options }).format(date);
  function read(key, fallback) {
    try { const data = localStorage.getItem(key); return data ? JSON.parse(data) : fallback; } catch { return fallback; }
  }
  function store(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); return true; } catch { return false; }
  }
  let toastTimer;
  function toast(message) {
    const el = $('#toast');
    clearTimeout(toastTimer);
    el.textContent = message;
    el.hidden = false;
    toastTimer = setTimeout(() => { el.hidden = true; }, 3600);
  }
  function download(name, text, type = 'text/plain;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function safeFilename(value) { return value.replace(/[\\/:*?"<>|\u0000-\u001F]/g, '_').slice(0, 60); }

  $$('[data-couple-short]').forEach(el => { el.textContent = weddingTitle; });
  $$('[data-couple-invite]').forEach(el => { el.textContent = `${weddingTitle}邀请`; });
  $$('[data-inviter]').forEach(el => { el.textContent = couple; });
  $$('[data-footer-name]').forEach(el => { el.textContent = `${weddingTitle}邀请`; });
  document.title = `${weddingTitle}邀请 · 以爱之名，共赴余生`;
  if (validDate) {
    $('[data-date-short]').textContent = fmt(fullDate, { month: 'long', day: 'numeric' });
    $('[data-full-date]').textContent = fmt(fullDate, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false });
    $('#calendar-button').disabled = false;
    $('#calendar-button').textContent = '存入我的日历';
    $('.dialog-intro').textContent = '记录你的出席意向，期待这一天与你相见。';
    $('[data-art-caption]').textContent = '佳期将至 · 敬候相聚';
  }
  if (venue) $('[data-venue-short]').textContent = venue;
  if (venue || address) $('[data-full-venue]').textContent = [venue, address].filter(Boolean).join(' · ');
  if (config.mapUrl) {
    try {
      const map = new URL(config.mapUrl);
      if (['https:', 'http:'].includes(map.protocol)) {
        const a = $('#map-link');
        a.href = map.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.removeAttribute('aria-disabled'); a.textContent = '查看婚礼位置';
      }
    } catch { /* 保留明确的待公布状态。 */ }
  }
  $('#map-link').addEventListener('click', event => {
    if (event.currentTarget.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
  const defaultSchedule = [
    { title: '迎宾相聚', description: '拥抱久违的亲友，把欢喜留在合影里。', time: '时间待定' },
    { title: '婚礼仪式', description: '在大家的见证下，说出一生的约定。', time: '时间待定' },
    { title: '喜宴开席', description: '举杯，把祝福与美好一同珍藏。', time: '时间待定' }
  ];
  const schedule = Array.isArray(config.schedule) && config.schedule.length ? config.schedule : defaultSchedule;
  schedule.forEach(item => {
    const li = document.createElement('li');
    const row = document.createElement('div'); row.className = 'schedule-row';
    const title = document.createElement('h3'); title.textContent = String(item.title || '婚礼时刻');
    const time = document.createElement('span'); time.className = 'schedule-time'; time.textContent = String(item.time || '时间待定');
    const desc = document.createElement('p'); desc.textContent = String(item.description || '');
    row.append(title, time); li.append(row, desc); $('#schedule-list').append(li);
  });

  const mobileRsvp = $('.mobile-rsvp');
  if ('IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver(entries => {
      mobileRsvp.hidden = entries[0].isIntersecting;
    }, { threshold: 0 });
    heroObserver.observe($('.hero'));
  }

  const menu = $('.menu-toggle');
  menu.addEventListener('click', () => {
    const expanded = menu.getAttribute('aria-expanded') === 'true';
    menu.setAttribute('aria-expanded', String(!expanded));
    menu.setAttribute('aria-label', expanded ? '展开导航' : '收起导航');
    $('#mobile-nav').hidden = expanded;
  });
  $$('#mobile-nav a').forEach(link => link.addEventListener('click', () => {
    menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', '展开导航'); $('#mobile-nav').hidden = true;
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !$('#mobile-nav').hidden) {
      $('#mobile-nav').hidden = true; menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', '展开导航'); menu.focus();
    }
  });

  const loadedWishes = read(KEYS.wishes, []);
  let wishes = Array.isArray(loadedWishes) ? loadedWishes.filter(item => item && typeof item.name === 'string' && typeof item.message === 'string' && typeof item.id === 'string').slice(0, 100).map(item => ({ id: item.id.slice(0, 80), name: item.name.slice(0, 30), message: item.message.slice(0, 280), date: Number.isFinite(Number(item.date)) ? Number(item.date) : Date.now() })) : [];
  function renderWishes() {
    const list = $('#wish-list'); list.replaceChildren();
    $('#export-wishes').hidden = !wishes.length;
    $('#wish-wall-title').textContent = wishes.length ? `珍藏的心意 · ${wishes.length} 份` : '在这里，珍藏心意';
    if (!wishes.length) {
      const p = document.createElement('p'); p.className = 'empty-wishes'; p.textContent = '第一份祝福，等你来写。';
      const span = document.createElement('span'); span.textContent = '让美好的话，从此刻开始。'; p.append(span); list.append(p); return;
    }
    wishes.forEach(item => {
      const article = document.createElement('article'); article.className = 'wish-entry';
      const top = document.createElement('div'); top.className = 'wish-entry-top';
      const name = document.createElement('span'); name.className = 'wish-entry-name'; name.textContent = item.name;
      const date = document.createElement('span'); date.textContent = fmt(new Date(item.date), { month: 'long', day: 'numeric' });
      const message = document.createElement('p'); message.textContent = item.message;
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'wish-entry-delete'; remove.textContent = '删除这份祝福'; remove.setAttribute('aria-label', `删除${item.name}在本机留下的祝福`);
      remove.addEventListener('click', () => {
        wishes = wishes.filter(wish => wish.id !== item.id);
        const persisted = store(KEYS.wishes, wishes); renderWishes();
        $('#wish-name').focus({ preventScroll: true });
        toast(persisted ? '已从本机删除这份祝福' : '已删除，当前浏览器无法长期保存变更');
      });
      top.append(name, date); article.append(top, message, remove); list.append(article);
    });
  }
  $('#wish-message').addEventListener('input', event => { $('#wish-counter').textContent = `${event.target.value.length} / 280`; $('#wish-error').hidden = true; });
  $('#wish-name').addEventListener('input', () => { $('#wish-error').hidden = true; });
  $('#wish-form').addEventListener('submit', event => {
    event.preventDefault();
    const name = $('#wish-name').value.trim(); const message = $('#wish-message').value.trim();
    const error = $('#wish-error');
    if (!name || !message || name.length > 30 || message.length > 280) {
      error.textContent = !name ? '请留下你的名字。' : !message ? '请写下一句祝福。' : '请缩短名字或祝福后再保存。'; error.hidden = false; (!name ? $('#wish-name') : $('#wish-message')).focus(); return;
    }
    if (wishes.length >= 100) { error.textContent = '当前设备已保存 100 份祝福，请先导出并整理。'; error.hidden = false; return; }
    wishes.unshift({ id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`, name, message, date: Date.now() });
    const persisted = store(KEYS.wishes, wishes);
    renderWishes(); $('#wish-form').reset(); $('#wish-counter').textContent = '0 / 280'; error.hidden = true;
    if (!persisted) $('#wish-storage-note').textContent = '浏览器未允许本地存储，请及时导出；关闭后可能丢失。';
    toast(persisted ? '这份祝福，已珍藏在当前浏览器' : '已暂存，请导出祝福以免丢失');
  });
  $('#export-wishes').addEventListener('click', () => {
    if (!wishes.length) return;
    const text = `${weddingTitle} · 珍藏的心意\n（来自本机保存的祝福）\n\n` + wishes.map(wish => `${wish.name} · ${fmt(new Date(wish.date), { year: 'numeric', month: 'long', day: 'numeric' })}\n${wish.message}`).join('\n\n————\n\n');
    download(`${safeFilename(weddingTitle)}-祝福.txt`, text); toast('祝福已导出，可将文件分享给新人');
  });
  renderWishes();

  const dialog = $('#rsvp-dialog');
  const rsvpForm = $('#rsvp-form');
  const attendanceLabels = { yes: '期待赴约', maybe: '还需确认', no: '遥寄祝福' };
  const loadedRsvp = read(KEYS.rsvp, null);
  let savedRsvp = loadedRsvp && typeof loadedRsvp.name === 'string' && Object.hasOwn(attendanceLabels, loadedRsvp.attendance) ? loadedRsvp : null;
  let dialogOpener;
  function updateGuestCount() {
    const no = rsvpForm.elements.attendance.value === 'no';
    $('#guest-count-wrap').hidden = no; $('#guest-count').disabled = no;
  }
  function openRsvp(event) {
    dialogOpener = event?.currentTarget || document.activeElement;
    rsvpForm.reset(); $('#rsvp-error').hidden = true; $('#rsvp-saved-note').hidden = true;
    if (savedRsvp) {
      $('#guest-name').value = savedRsvp.name.slice(0, 30);
      rsvpForm.elements.attendance.value = savedRsvp.attendance;
      $('#guest-count').value = String(Math.min(6, Math.max(1, Number(savedRsvp.guests) || 1)));
      $('#guest-note').value = String(savedRsvp.note || '').slice(0, 160);
      $('#rsvp-saved-note').textContent = '已载入你在此设备保存的意向，可修改后重新保存。';
      $('#rsvp-saved-note').hidden = false;
    }
    $('#download-rsvp').hidden = !savedRsvp;
    updateGuestCount(); dialog.showModal(); document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => $('#guest-name').focus());
  }
  $$('[data-open-rsvp]').forEach(button => button.addEventListener('click', openRsvp));
  $('[data-close-rsvp]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; dialogOpener?.focus({ preventScroll: true }); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  rsvpForm.addEventListener('input', () => { $('#rsvp-error').hidden = true; $('#rsvp-saved-note').hidden = true; $('#download-rsvp').hidden = true; });
  $$('input[name=attendance]', rsvpForm).forEach(radio => radio.addEventListener('change', updateGuestCount));
  rsvpForm.addEventListener('submit', event => {
    event.preventDefault();
    const name = $('#guest-name').value.trim();
    const attendance = rsvpForm.elements.attendance.value;
    const note = $('#guest-note').value.trim();
    if (!name || name.length > 30 || note.length > 160 || !Object.hasOwn(attendanceLabels, attendance)) {
      $('#rsvp-error').textContent = '请检查你的名字和登记内容。'; $('#rsvp-error').hidden = false; $('#guest-name').focus(); return;
    }
    savedRsvp = { name, attendance, guests: attendance === 'no' ? 0 : Number($('#guest-count').value), note, savedAt: new Date().toISOString() };
    const persisted = store(KEYS.rsvp, savedRsvp);
    $('#download-rsvp').hidden = false;
    $('#rsvp-saved-note').textContent = persisted ? '意向已保存在此设备。请下载登记卡，分享给新人。' : '当前浏览器无法长期存储，请下载登记卡保存。';
    $('#rsvp-saved-note').hidden = false;
    toast(persisted ? '已保存你的出席意向' : '已暂存意向，请下载登记卡');
  });
  $('#download-rsvp').addEventListener('click', () => {
    if (!savedRsvp) return;
    const text = [`${weddingTitle} · 出席意向`, '', `姓名：${savedRsvp.name}`, `意向：${attendanceLabels[savedRsvp.attendance]}`, `预计人数：${savedRsvp.guests} 位`, `备注：${savedRsvp.note || '无'}`, '', '此卡为个人填写的意向，需自行分享给新人确认。'].join('\n');
    download(`${safeFilename(weddingTitle)}-${safeFilename(savedRsvp.name)}-出席意向.txt`, text);
  });

  const invitationText = () => `${weddingTitle}邀请\n\n亲爱的家人与朋友：\n我们即将携手，开启人生的新一程。诚挚邀请你见证幸福时刻。\n\n婚礼日期：${validDate ? fmt(fullDate, { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '待公布'}\n婚礼地点：${[venue, address].filter(Boolean).join(' · ') || '待公布'}\n\n愿喜悦有你，圆满有你。\n${couple} 敬邀`;
  $('#copy-invitation').addEventListener('click', async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(invitationText()); toast('邀请文字已复制，可以分享给亲友');
    } catch {
      download(`${safeFilename(weddingTitle)}-邀请文字.txt`, invitationText()); toast('浏览器未允许复制，已为你下载邀请文字');
    }
  });
  $('#calendar-button').addEventListener('click', () => {
    if (!validDate) return;
    const stamp = date => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const escape = value => String(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//CN', 'BEGIN:VEVENT', `UID:${Date.now()}@wedding.local`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(fullDate)}`];
    const end = config.endsAt ? new Date(config.endsAt) : null;
    if (end && Number.isFinite(end.getTime()) && end > fullDate) lines.push(`DTEND:${stamp(end)}`);
    lines.push(`SUMMARY:${escape(weddingTitle)}`, `DESCRIPTION:${escape(invitationText())}`);
    if (venue || address) lines.push(`LOCATION:${escape([venue, address].filter(Boolean).join(' '))}`);
    lines.push('END:VEVENT', 'END:VCALENDAR', '');
    download(`${safeFilename(weddingTitle)}.ics`, lines.join('\r\n'), 'text/calendar;charset=utf-8');
  });
})();
