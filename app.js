(() => {
  const app = document.querySelector('#app');
  const i18n = window.SafeSpaceI18n;
  const APP_BASE = (() => { const p = new URL(document.querySelector('base')?.getAttribute('href') || './', location.href).pathname; return p.endsWith('/') ? p : p + '/'; })();
  const DB_NAME = 'safespace-local-prototype';
  const TYPES = [
    ['speech', 'Verbal harassment', 'Mean words, threats, teasing, or name-calling'],
    ['body', 'Physical bullying', 'Hitting, pushing, or damaging belongings'],
    ['screen', 'Cyberbullying', 'Hurtful messages, posts, or sharing online'],
    ['group', 'Social exclusion or rumors', 'Being left out, targeted, or talked about'],
    ['eye', 'I saw someone being bullied', 'I want to help someone else'],
    ['more', 'Something else', 'Another situation that does not fit above']
  ];
  const PLACES = ['Classroom', 'Hallway', 'Restroom', 'Cafeteria', 'Online / social media', 'Outside school'];
  const STATUS = ['Received', 'Under Review', 'Action Taken', 'Resolved'];
  const wordA = ['Quiet', 'Kind', 'Blue', 'Cedar', 'Brave', 'River', 'Soft', 'Cloud'];
  const wordB = ['Harbor', 'Garden', 'Meadow', 'Lantern', 'Willow', 'Morning', 'Pebble', 'Sky'];
  let selectedType = '';
  let selectedPlaces = [];
  let selectedUrgency = 'Medium';
  let currentReport = null;
  let currentRoute = '';

  const icon = (name, size = 20) => {
    const paths = {
      speech: '<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8 8 0 0 1-4-.9L3 20l1.9-4A7 7 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 3.1 8 7Z"/><path d="M8 11h8M8 14h5"/>',
      body: '<path d="M8 4 5 7l2 3-2 4 3 6h3l1-5 2 5h3l2-8-3-3-1-5-3 2-4-2Z"/>',
      screen: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h8M8 11h5M10 17h4"/>',
      group: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.3"/><path d="M3.5 19c.4-3.2 2.2-5 5.5-5s5.1 1.8 5.5 5M15 14c2.9-.2 4.7 1.4 5 4"/>',
      eye: '<path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/>',
      more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
      shield: '<path d="M12 3 19 6v5c0 4.6-3 8.1-7 10-4-1.9-7-5.4-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
      lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
      arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      upload: '<path d="M12 16V4m-4 4 4-4 4 4"/><path d="M4 16v4h16v-4"/>',
      heart: '<path d="M20.8 8.8c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10A4.8 4.8 0 0 1 12 6.1a4.8 4.8 0 0 1 8.8 2.7Z"/>',
      send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',
      exit: '<path d="M9 4H5v16h4M14 8l4 4-4 4m4-4H9"/>',
      back: '<path d="m15 18-6-6 6-6"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
      close: '<path d="m6 6 12 12M18 6 6 18"/>'
    };
    return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.more}</svg>`;
  };

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dateText = value => value ? new Date(value).toLocaleString(i18n.language==='mn'?'mn-MN':undefined, {dateStyle:'medium', timeStyle:'short'}) : 'Not provided';
  const routeUrl = path => path === "/" ? APP_BASE : APP_BASE + path.split("/").filter(Boolean).join("/") + "/";
  const navigate = path => { history.pushState({}, "", routeUrl(path)); render(); window.scrollTo(0, 0); };
  const openDb = () => new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Storage unavailable'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains('reports')) db.createObjectStore('reports', {keyPath:'id'}); };
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
  async function readAll() {
    try { const db = await openDb(); return await new Promise((resolve, reject) => { const req = db.transaction('reports').objectStore('reports').getAll(); req.onsuccess = () => resolve(req.result || []); req.onerror = () => reject(req.error); }); }
    catch { try { return JSON.parse(localStorage.getItem(DB_NAME) || '[]'); } catch { return []; } }
  }
  async function writeReport(report) {
    try { const db = await openDb(); await new Promise((resolve, reject) => { const tx = db.transaction('reports', 'readwrite'); tx.objectStore('reports').put(report); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); }); }
    catch { const reports = await readAll(); const next = reports.filter(r => r.id !== report.id).concat(report); localStorage.setItem(DB_NAME, JSON.stringify(next.map(r => ({...r, evidence:[]})))); }
  }
  const getReport = async (pin, phrase) => (await readAll()).find(r => r.pin === pin && r.phrase.toLowerCase() === phrase.toLowerCase());
  const header = (subtitle = 'A safe way to speak up') => `<header class="site-header"><a class="brand" href="${APP_BASE}" aria-label="SafeSpace home"><span class="brand-icon">${icon('shield',23)}</span><span class="brand-name">SafeSpace<span class="brand-dot">.</span><small>${subtitle}</small></span></a><div class="header-actions"><div class="language-switch" role="group" aria-label="Select language"><button type="button" data-language="en" aria-label="Switch to English">EN</button><button type="button" data-language="mn" aria-label="Switch to Mongolian">МН</button></div><span class="privacy-note">${icon('lock',15)} No account needed</span><button class="quick-exit" id="quick-exit" type="button" aria-label="Quick exit to a neutral page">${icon('exit',16)} <span>Quick exit</span></button></div></header>`;
  const footer = () => `<footer class="site-footer"><div class="footer-inner"><span>${icon('heart',15)} You deserve to feel safe at school.</span><nav><a href="${APP_BASE}check-status/">Check a report</a><a href="${APP_BASE}admin/">Counselor login</a></nav></div><div class="emergency"><div><b>Need help right now?</b><span>If someone is in immediate danger, go to a trusted adult or call local emergency services.</span></div><div class="emergency-links"><a href="tel:102"><small>POLICE</small><b>102</b></a><a href="tel:103"><small>AMBULANCE</small><b>103</b></a><a href="tel:108"><small>CHILD HELPLINE</small><b>108</b></a></div><p>Emergency numbers shown for Mongolia. If you are elsewhere, use your local emergency number.</p></div><div class="local-demo-note">No tracking cookies, public report feed, visitor list, or leaderboard. Reports stay in this browser in this prototype.</div></footer>`;
  function shell(content, subtitle) { app.innerHTML = `${header(subtitle)}${content}${footer()}<div class="toast" id="toast" role="status" aria-live="polite"></div>`; i18n.apply(app); document.querySelectorAll('[data-language]').forEach(button=>button.addEventListener('click',()=>{i18n.set(button.dataset.language);i18n.apply(app);document.querySelectorAll('.record-button').forEach(b=>{b.textContent=i18n.translate(b.dataset.recording==='true'?'Stop recording':'Record an audio message');const s=document.querySelector(b.id==='record-audio'?'#record-status':'#reply-record-status');if(s&&!s.hidden)s.textContent=i18n.translate(b.dataset.recording==='true'?'Recording… tap Stop recording when you are done.':'Audio message added.')})})); document.querySelector('#quick-exit')?.addEventListener('click', quickExit); }

  function home() {
    selectedType = ''; selectedPlaces = []; selectedUrgency = 'Medium'; currentReport = null;
    shell(`<main class="page home-page"><section class="intro"><div class="eyebrow"><span class="eyebrow-dot"></span> YOU'RE IN THE RIGHT PLACE</div><h1>You can tell us<br><em>what's going on.</em></h1><p class="intro-copy">You don't have to handle bullying by yourself. Share what happened and a trusted adult at school can help.</p><div class="reassurance">${icon('shield',18)} <span><b>You can stay anonymous.</b> You do not need to give your name to send a report.</span></div></section>
      <form id="report-form" class="report-form" novalidate>
        <section class="form-section"><div class="section-heading"><span class="step-number">01</span><div><h2>What happened?</h2><p>Choose the closest match. You can explain more below.</p></div></div><div class="type-grid">${TYPES.map(([ico,title,desc])=>`<button type="button" class="type-card" data-type="${escapeHtml(title)}" aria-pressed="false"><span class="type-icon">${icon(ico,21)}</span><span class="type-copy"><b>${title}</b><small>${desc}</small></span><span class="radio-dot"></span></button>`).join('')}</div><p class="field-error" id="type-error" hidden>Please choose the option that fits best.</p></section>
        <section class="form-section"><div class="section-heading"><span class="step-number">02</span><div><h2>A little more context</h2><p>Share only what you feel comfortable sharing.</p></div></div><label class="field-label" for="involved">Who is involved? <span>Optional</span></label><input class="text-input" id="involved" maxlength="160" autocomplete="off" placeholder="Names, grades, or descriptions — if you know them"><p class="input-hint">You can leave this blank. A name is never required.</p><div class="field-two"><div><label class="field-label" for="where">Where did this happen? <span>Optional</span></label><input class="text-input" id="where" maxlength="180" autocomplete="off" placeholder="Describe the place, like near the gym or in a group chat"></div><div><label class="field-label" for="happened">When did it happen? <span>Optional</span></label><input class="text-input" type="datetime-local" id="happened"></div></div><label class="field-label" for="story">What happened? <span class="required-label">Required</span></label><textarea class="text-input story-input" id="story" maxlength="3000" required placeholder="Tell us what you saw or experienced. What happened, and is it still going on?"></textarea><div class="char-row"><span>Share as much or as little as you'd like.</span><span id="char-count">0 / 3000</span></div><div class="upload-box"><label class="upload-label" for="evidence">${icon('upload',20)}<span><b>Add a photo, audio message, or file</b><small>Optional · any file type · up to 15 MB each</small></span><span class="upload-action">Choose files</span></label><button class="record-button" id="record-audio" type="button">Record an audio message</button><p class="record-status" id="record-status" role="status" hidden></p><input id="evidence" type="file" multiple hidden><div id="file-list" class="file-list"></div><p class="upload-privacy">${icon('shield',15)} Files stay on this demo device. Images are reprocessed when supported; other files may contain identifying details.</p></div></section>
        <section class="form-section"><div class="section-heading"><span class="step-number">03</span><div><h2>What kind of support?</h2><p>This helps us understand what to do next.</p></div></div><label class="field-label" for="support-preference">What kind of support would help? <span>Optional</span></label><textarea class="text-input support-input" id="support-preference" maxlength="1200" placeholder="Tell us what would help you feel safer or supported."></textarea><p class="input-hint">You can write anything that would be helpful.</p><fieldset class="urgency-field"><legend class="field-label">How urgent does this feel to you?</legend><div class="urgency-options"><label class="urgency-option"><input type="radio" name="urgency" value="Low"><span class="urgency-dot"></span><span><b>Low</b><small>I want someone to know</small></span></label><label class="urgency-option"><input type="radio" name="urgency" value="Medium" checked><span class="urgency-dot"></span><span><b>Medium</b><small>This keeps happening</small></span></label><label class="urgency-option high-option"><input type="radio" name="urgency" value="High"><span class="urgency-dot"></span><span><b>High</b><small>Someone may be in danger</small></span></label></div></fieldset><label class="check-row"><input type="checkbox" id="counselor-request"><span class="checkmark"></span><span><b>I'd like a counselor to check in with me privately</b><small>Optional. You can still submit without sharing how to reach you.</small></span></label><div class="contact-fields" id="contact-fields" hidden><label class="field-label" for="contact-pref">How could they reach you? <span>Optional</span></label><input class="text-input" id="contact-pref" maxlength="180" autocomplete="off" placeholder="A first name, school email, or another safe way to reach you"><p class="input-hint">Only include contact details if it feels safe. This may identify you to school staff.</p></div><label class="check-row consent-row"><input type="checkbox" id="understand"><span class="checkmark"></span><span><b>I understand this report is stored on this demo device.</b><small>This prototype does not send reports to school staff.</small></span></label></section>
        <div class="submit-area"><button class="submit-button" type="submit">Send anonymously <span>${icon('arrow',18)}</span></button><p>${icon('lock',14)} No name or login is required. Keep your case code to check for replies.</p><p class="field-error" id="submit-error" hidden></p></div>
      </form><section class="lower-links"><a href="${APP_BASE}check-status/">${icon('lock',17)} <span><b>Already sent a report?</b><small>Check for a reply with your case code</small></span>${icon('arrow',17)}</a><div class="promise-card">${icon('heart',19)} <div><b>You can ask for help without having all the answers.</b><span>A school counselor can help you figure out what comes next.</span></div></div></section></main>`, 'A safe way to speak up');
    document.querySelectorAll('.type-card').forEach(btn => btn.addEventListener('click', () => { selectedType = btn.dataset.type; document.querySelectorAll('.type-card').forEach(b=>{b.classList.toggle('selected',b===btn);b.setAttribute('aria-pressed',b===btn?'true':'false')}); document.querySelector('#type-error').hidden=true; }));
    document.querySelectorAll('.place-chip').forEach(btn => btn.addEventListener('click', () => { const p=btn.dataset.place; selectedPlaces=selectedPlaces.includes(p)?selectedPlaces.filter(x=>x!==p):[...selectedPlaces,p]; btn.classList.toggle('selected',selectedPlaces.includes(p));btn.setAttribute('aria-pressed',String(selectedPlaces.includes(p))); }));
    document.querySelector('#story').addEventListener('input',e=>document.querySelector('#char-count').textContent=`${e.target.value.length} / 3000`);
    document.querySelector('#counselor-request').addEventListener('change',e=>document.querySelector('#contact-fields').hidden=!e.target.checked);
    document.querySelectorAll('input[name="urgency"]').forEach(el=>el.addEventListener('change',e=>selectedUrgency=e.target.value));
    document.querySelector('#evidence').addEventListener('change', fileChanged);
    document.querySelector('#record-audio').addEventListener('click',e=>toggleAudioRecording(e.currentTarget,document.querySelector('#record-status'),file=>{if(preparedFiles.length>=5){toast('Choose up to 5 files, each no larger than 15 MB.');return}preparedFiles.push(file);drawPreparedFiles()}));
    document.querySelector('#report-form').addEventListener('submit', submitReport);
  }

  let preparedFiles = [];
  function drawPreparedFiles() {
    const list=document.querySelector('#file-list'); if(!list)return;
    list.innerHTML=preparedFiles.map((f,i)=>`<span class="file-pill">${icon('screen',14)} ${escapeHtml(f.name)} <button type="button" data-remove-file="${i}" aria-label="Remove image">${icon('close',14)}</button></span>`).join('');
    list.querySelectorAll('[data-remove-file]').forEach(b=>b.addEventListener('click',()=>{preparedFiles.splice(Number(b.dataset.removeFile),1);drawPreparedFiles()}));
  }
  async function prepareAttachment(file,index) {
    let blob=file; let name=file.name || 'attachment-'+(index+1);
    if(file.type.startsWith('image/')){
      try {
        const bitmap=await createImageBitmap(file); const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
        const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
        const target=file.type==='image/png'?'image/png':'image/jpeg';
        blob=await new Promise(resolve=>canvas.toBlob(resolve,target,target==='image/jpeg' ? 0.78 : undefined))||file;bitmap.close();
        name='image-'+(index+1)+(target==='image/png'?'.png':'.jpg');
      } catch { /* Keep the original image when the browser cannot decode it. */ }
    }
    return {name,type:blob.type||file.type||'application/octet-stream',blob};
  }
  async function fileChanged(e) {
    const files=[...e.target.files];const list=document.querySelector('#file-list');preparedFiles=[];
    if(files.length>5||files.some(f=>f.size>15*1024*1024)){toast('Choose up to 5 files, each no larger than 15 MB.');e.target.value='';return;}
    list.innerHTML='<span class="processing">Preparing files…</span>';
    for(let i=0;i<files.length;i++)preparedFiles.push(await prepareAttachment(files[i],i));
    drawPreparedFiles();
  }
  let activeAudioRecorder=null;
  async function toggleAudioRecording(button,status,onDone){
    if(button.dataset.recording==='true'){if(activeAudioRecorder&&activeAudioRecorder.state==='recording')activeAudioRecorder.stop();return;}
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast(i18n.translate('Microphone access is needed to record audio. You can attach an audio file instead.'));return;}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});const recorder=new MediaRecorder(stream);const chunks=[];
      activeAudioRecorder=recorder;recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onstop=()=>{const type=recorder.mimeType||'audio/webm';const blob=new Blob(chunks,{type});const ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';onDone({name:'audio-message-'+Date.now()+'.'+ext,type,blob});stream.getTracks().forEach(track=>track.stop());button.dataset.recording='false';button.textContent=i18n.translate('Record an audio message');status.textContent=i18n.translate('Audio message added.');status.hidden=false;activeAudioRecorder=null;};
      recorder.start();button.dataset.recording='true';button.textContent=i18n.translate('Stop recording');status.textContent=i18n.translate('Recording… tap Stop recording when you are done.');status.hidden=false;
      setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},120000);
    }catch{toast('Microphone access is needed to record audio. You can attach an audio file instead.');}
  }

  async function submitReport(e) {
    e.preventDefault(); const err=document.querySelector('#submit-error'); err.hidden=true;
    const story=document.querySelector('#story').value.trim(); const consent=document.querySelector('#understand').checked;
    if(!selectedType){document.querySelector('#type-error').hidden=false;document.querySelector('.form-section').scrollIntoView({behavior:'smooth'});return;}
    if(story.length<8){err.textContent=i18n.translate('Please add a little more about what happened (at least a few words).');err.hidden=false;document.querySelector('#story').focus();return;}
    if(!consent){err.textContent=i18n.translate('Please read and accept the note about this local demo before sending.');err.hidden=false;return;}
    const reports=await readAll(); let pin; do {pin=Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')} while(reports.some(r=>r.pin===pin));
    const phrase=`${wordA[Math.floor(Math.random()*wordA.length)]} ${wordB[Math.floor(Math.random()*wordB.length)]} ${Math.floor(10+Math.random()*90)}`;
    const report={id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`,pin,phrase,type:selectedType,people:document.querySelector('#involved').value.trim(),places:[document.querySelector('#where').value.trim()].filter(Boolean),support:document.querySelector('#support-preference').value.trim(),happened:document.querySelector('#happened').value,story,urgency:selectedUrgency,wantsCounselor:document.querySelector('#counselor-request').checked,contact:document.querySelector('#contact-pref').value.trim(),status:'Received',createdAt:new Date().toISOString(),messages:[],notes:'',evidence:preparedFiles};
    await writeReport(report); currentReport=report; preparedFiles=[]; confirmation(report);
  }

  function confirmation(r) {
    shell(`<main class="page confirmation-page"><div class="success-icon">${icon('shield',31)}</div><div class="eyebrow">YOUR REPORT IS READY</div><h1>Thank you for<br><em>speaking up.</em></h1><p class="intro-copy">Your report has been saved in this browser. In a real school service, this is where it would reach your counselor.</p><div class="case-card"><div class="case-card-title">${icon('lock',17)} YOUR ANONYMOUS CASE CODE</div><div class="case-code">${r.pin}</div><p>Write this code down or take a screenshot. You'll need it to check for replies.</p><div class="case-divider"></div><div class="passphrase-label">AND YOUR PRIVATE PASSPHRASE</div><div class="case-phrase">${escapeHtml(r.phrase)}</div><p class="passphrase-warning">Keep both somewhere private. They cannot be recovered if lost.</p></div><div class="next-actions"><a class="submit-button" href="${APP_BASE}check-status/">Check for counselor replies <span>${icon('arrow',18)}</span></a><button id="new-report" type="button" class="secondary-button">Return to home</button></div><div class="demo-callout">${icon('shield',17)} <span><b>Prototype only:</b> This report stays on this device and is not shared with a counselor.</span></div></main>`, 'Your report');
    document.querySelector('#new-report').addEventListener('click',()=>navigate('/'));
  }

  function statusPage() {
    shell(`<main class="page subpage"><a class="back-link" href="${APP_BASE}">${icon('back',17)} Back to home</a><section class="subpage-intro"><div class="eyebrow">YOUR REPORT, YOUR PACE</div><h1>Check in on<br><em>your report.</em></h1><p class="intro-copy">Enter your case code and passphrase to read updates or reply to your counselor. Your name is not needed.</p></section><form id="lookup-form" class="lookup-card"><label class="field-label" for="case-pin">6-character case code</label><input class="text-input case-input" id="case-pin" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="For example, 84XK2P" required><label class="field-label" for="case-phrase">Private passphrase</label><input class="text-input" id="case-phrase" maxlength="80" autocomplete="off" placeholder="The three words from your confirmation" required><p class="field-error" id="lookup-error" hidden>We couldn't find a report with that code and passphrase. Check them and try again.</p><button class="submit-button" type="submit">Find my report <span>${icon('arrow',18)}</span></button><div class="lookup-help">${icon('lock',16)} Only someone with both details can open the conversation.</div></form><div id="report-thread"></div></main>`, 'Check a report');
    document.querySelector('#case-pin').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,'')});
    document.querySelector('#lookup-form').addEventListener('submit',async e=>{e.preventDefault();const pin=document.querySelector('#case-pin').value.trim();const phrase=document.querySelector('#case-phrase').value.trim();const report=await getReport(pin,phrase);const error=document.querySelector('#lookup-error');error.hidden=!!report;if(report){currentReport=report;renderThread(report);}});
  }
  function renderThread(r) {
    const thread=document.querySelector('#report-thread'); let replyFiles=[];
    thread.innerHTML=`<section class="thread-card"><div class="thread-head"><div><div class="eyebrow">CASE ${escapeHtml(r.pin)}</div><h2>Your report</h2></div><span class="status-badge ${r.status.toLowerCase().replaceAll(' ','-')}">${escapeHtml(r.status)}</span></div><div class="thread-summary"><div><small>TYPE</small><b>${escapeHtml(r.type)}</b></div><div><small>SENT</small><b>${dateText(r.createdAt)}</b></div><div><small>URGENCY</small><b>${escapeHtml(r.urgency)}</b></div></div><div class="message-list">${r.messages.length?r.messages.map(m=>`<article class="message ${m.from==='you'?'from-student':''}"><small>${m.from==='you'?'You':'School counselor'} · ${dateText(m.at)}</small><p>${escapeHtml(m.text)}</p></article>`).join(''):`<div class="empty-thread">${icon('heart',21)}<b>No messages yet</b><span>If your counselor has a question, it will appear here.</span></div>`}</div><form id="reply-form" class="reply-form"><label class="field-label" for="reply-message">Your reply</label><textarea id="reply-message" class="text-input" maxlength="1200" placeholder="Type a message to your counselor…"></textarea><label class="upload-label mini-upload" for="reply-evidence">${icon('upload',17)} Attach files <small>(optional)</small><input id="reply-evidence" type="file" multiple hidden></label><button class="record-button" id="record-reply-audio" type="button">Record an audio message</button><p class="record-status" id="reply-record-status" role="status" hidden></p><div id="reply-attachment-list" class="file-list"></div><button class="submit-button" type="submit">Send reply <span>${icon('send',17)}</span></button><p class="input-hint">Messages are saved on this demo device.</p></form></section>`;
    i18n.apply(thread);
    const replyInput=document.querySelector('#reply-evidence');
    replyInput.addEventListener('change',async e=>{const files=[...e.target.files];if(files.length>5||files.some(f=>f.size>15*1024*1024)){toast('Choose up to 5 files, each no larger than 15 MB.');e.target.value='';return;}replyFiles=[];for(let i=0;i<files.length;i++)replyFiles.push(await prepareAttachment(files[i],i));document.querySelector('#reply-attachment-list').innerHTML=replyFiles.map(f=>`<span class="file-pill">${escapeHtml(f.name)}</span>`).join('');});
    document.querySelector('#record-reply-audio').addEventListener('click',e=>toggleAudioRecording(e.currentTarget,document.querySelector('#reply-record-status'),file=>{if(replyFiles.length>=5){toast('Choose up to 5 files, each no larger than 15 MB.');return}replyFiles.push(file);document.querySelector('#reply-attachment-list').innerHTML=replyFiles.map(f=>`<span class="file-pill">${escapeHtml(f.name)}</span>`).join('')}));
    document.querySelector('#reply-form').addEventListener('submit',async e=>{e.preventDefault();const text=document.querySelector('#reply-message').value.trim();if(!text&&!replyFiles.length)return;const reports=await readAll();const target=reports.find(x=>x.id===r.id);target.messages.push({from:'you',text:text||i18n.translate('Shared an attachment.'),at:new Date().toISOString()});target.evidence=[...(target.evidence||[]),...replyFiles];await writeReport(target);renderThread(target);toast('Your reply was saved.');});
  }

  function adminPage() {
    if(location.hostname!=='localhost'&&location.hostname!=='127.0.0.1'){
      shell('<main class="page subpage"><section class="subpage-intro"><div class="eyebrow">AUTHORIZED STAFF</div><h1>Counselor <em>workspace.</em></h1><p class="intro-copy">The counselor dashboard is disabled on this public demo so visitors cannot browse reports. Connect a secure school backend and staff authentication before enabling it.</p></section><div class="demo-callout"><span><b>No public report list or visitor list.</b> This demo keeps reports in this browser only.</span></div></main>','Counselor workspace');
      return;
    }
    shell('<main class="admin-page"><div id="admin-root"></div></main>','Counselor workspace');
    if(sessionStorage.getItem('safespace-admin')==='yes') renderDashboard(); else renderAdminLogin();
  }
  function renderAdminLogin() {
    const root=document.querySelector('#admin-root');root.innerHTML=`<section class="admin-login"><a class="back-link" href="${APP_BASE}">${icon('back',17)} Student portal</a><div class="admin-login-card"><div class="admin-symbol">${icon('shield',26)}</div><div class="eyebrow">AUTHORIZED STAFF</div><h1>Counselor<br><em>workspace.</em></h1><p>Sign in to review reports and send private replies.</p><form id="admin-login-form"><label class="field-label" for="staff-user">Staff username</label><input class="text-input" id="staff-user" autocomplete="username" required><label class="field-label" for="staff-pass">Password</label><input class="text-input" id="staff-pass" type="password" autocomplete="current-password" required><p class="field-error" id="admin-error" hidden>That username or password didn't match.</p><button class="submit-button">Sign in <span>${icon('arrow',18)}</span></button></form><div class="prototype-access"><b>Local prototype access</b><span>Username: counselor</span><span>Password: schoolhelp</span><small>This sample login is not real access control. Do not use this prototype with real reports.</small></div></div></section>`;
    i18n.apply(root);
    document.querySelector('#admin-login-form').addEventListener('submit',e=>{e.preventDefault();if(document.querySelector('#staff-user').value==='counselor'&&document.querySelector('#staff-pass').value==='schoolhelp'){sessionStorage.setItem('safespace-admin','yes');renderDashboard();}else document.querySelector('#admin-error').hidden=false;});
  }
  async function renderDashboard(filter='All') {
    const reports=(await readAll()).sort((a,b)=>({High:0,Medium:1,Low:2}[a.urgency]-({High:0,Medium:1,Low:2}[b.urgency]) || new Date(b.createdAt)-new Date(a.createdAt)));
    const active=reports.filter(r=>r.status!=='Resolved').length, high=reports.filter(r=>r.urgency==='High'&&r.status!=='Resolved').length;
    const root=document.querySelector('#admin-root');if(!root)return;
    root.innerHTML=`<div class="dashboard-head"><div><div class="eyebrow">SCHOOL COUNSELOR PORTAL</div><h1>Report <em>overview</em></h1><p>Review incoming reports and respond through the anonymous case thread.</p></div><button class="secondary-button" id="admin-logout">Sign out</button></div><div class="prototype-banner">${icon('shield',17)} <span><b>Local demo data.</b> Only reports saved in this browser are shown. This dashboard is not protected by a server login.</span></div><div class="metric-grid"><div class="metric-card"><small>ACTIVE REPORTS</small><b>${active}</b><span>Not yet resolved</span></div><div class="metric-card high-metric"><small>HIGH URGENCY</small><b>${high}</b><span>Needs prompt review</span></div><div class="metric-card"><small>AVG. RESPONSE TIME</small><b>—</b><span>Not available in demo</span></div><div class="metric-card"><small>TOTAL REPORTS</small><b>${reports.length}</b><span>Saved on this device</span></div></div><section class="dashboard-section"><div class="queue-heading"><div><h2>Report queue</h2><p>Sort by urgency, then most recent.</p></div><label class="filter-select"><span class="sr-only">Filter by status</span><select id="status-filter"><option>All</option>${STATUS.map(s=>`<option ${s===filter?'selected':''}>${s}</option>`).join('')}</select></label></div><div class="queue-list">${reports.filter(r=>filter==='All'||r.status===filter).length?reports.filter(r=>filter==='All'||r.status===filter).map(r=>`<button class="queue-item" data-report="${escapeHtml(r.id)}"><span class="queue-urgency ${r.urgency.toLowerCase()}"></span><span class="queue-main"><b>${escapeHtml(r.type)}</b><small>${escapeHtml(r.pin)} · ${dateText(r.createdAt)}</small><span>${escapeHtml((r.story||'').slice(0,130))}${r.story.length>130?'…':''}</span></span><span class="queue-meta"><span class="status-badge ${r.status.toLowerCase().replaceAll(' ','-')}">${escapeHtml(r.status)}</span><small>${escapeHtml(r.urgency)} urgency</small></span>${icon('arrow',17)}</button>`).join(''):'<div class="empty-queue">No reports here yet. When a student submits on this browser, it will appear in the queue.</div>'}</div></section><div class="hotspot-grid"><section class="dashboard-section"><h2>By incident type</h2><div class="breakdown">${breakdown(reports.map(r=>r.type))}</div></section><section class="dashboard-section"><h2>By reported location</h2><div class="breakdown">${breakdown(reports.flatMap(r=>r.places||[]))}</div></section></div><div id="case-detail"></div>`;
    i18n.apply(root);
    document.querySelector('#admin-logout').addEventListener('click',()=>{sessionStorage.removeItem('safespace-admin');renderAdminLogin()});
    document.querySelector('#status-filter').addEventListener('change',e=>renderDashboard(e.target.value));
    document.querySelectorAll('.queue-item').forEach(b=>b.addEventListener('click',()=>renderCaseDetail(b.dataset.report)));
  }
  function breakdown(values){if(!values.length)return '<p class="breakdown-empty">No reports yet.</p>';const counts=Object.entries(values.reduce((o,v)=>(o[v]=(o[v]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]);const max=counts[0][1];return counts.slice(0,5).map(([k,n])=>`<div class="break-row"><span>${escapeHtml(k)}</span><i><b style="width:${Math.round(n/max*100)}%"></b></i><strong>${n}</strong></div>`).join('')}
  async function renderCaseDetail(id) {
    const r=(await readAll()).find(x=>x.id===id);if(!r)return;const el=document.querySelector('#case-detail');
    el.innerHTML=`<section class="case-detail"><div class="case-detail-head"><div><div class="eyebrow">CASE ${escapeHtml(r.pin)}</div><h2>${escapeHtml(r.type)}</h2></div><button class="icon-button" id="close-detail" aria-label="Close case detail">${icon('close',19)}</button></div><div class="detail-grid"><div><small>STATUS</small><select id="edit-status">${STATUS.map(s=>`<option ${s===r.status?'selected':''}>${s}</option>`).join('')}</select></div><div><small>URGENCY</small><b>${escapeHtml(r.urgency)}</b></div><div><small>REPORTED</small><b>${dateText(r.createdAt)}</b></div><div><small>WHEN</small><b>${dateText(r.happened)}</b></div></div><div class="detail-block"><h3>Who is involved?</h3><p>${escapeHtml(r.people||'Not provided')}</p></div><div class="detail-block"><h3>Where?</h3><p>${escapeHtml((r.places||[]).join(', ')||'Not provided')}</p></div><div class="detail-block"><h3>What kind of support would help?</h3><p>${escapeHtml(r.support||'Not provided')}</p></div><div class="detail-block"><h3>What happened?</h3><p class="detail-story">${escapeHtml(r.story)}</p></div>${r.wantsCounselor?`<div class="detail-block"><h3>Private check-in requested</h3><p>${escapeHtml(r.contact||'Requested, but no contact details provided.')}</p></div>`:''}<div class="detail-block"><h3>Evidence</h3><div class="evidence-preview">${(r.evidence||[]).length?(r.evidence||[]).map((f,i)=>`<button data-evidence="${i}" class="evidence-file">${icon('screen',17)} ${escapeHtml(f.name||'Image')}</button>`).join(''):'<p>No images attached.</p>'}</div></div><div class="detail-block"><h3>Internal counselor notes</h3><textarea id="internal-notes" class="text-input" maxlength="3000" placeholder="Notes for school staff only…">${escapeHtml(r.notes||'')}</textarea><button class="secondary-button" id="save-notes">Save notes</button></div><div class="detail-block"><h3>Message to student</h3><p class="input-hint">This message appears in the anonymous case thread with code ${escapeHtml(r.pin)}.</p><textarea id="counselor-message" class="text-input" maxlength="1200" placeholder="Write a kind, clear follow-up question…"></textarea><button class="submit-button" id="send-message">Send message <span>${icon('send',17)}</span></button></div><div class="case-messages">${r.messages.length?`<h3>Conversation (${r.messages.length})</h3>${r.messages.map(m=>`<p><b>${m.from==='you'?'Student':'Counselor'}</b> · ${dateText(m.at)}<br>${escapeHtml(m.text)}</p>`).join('')}`:''}</div></section>`;
    i18n.apply(el);
    document.querySelector('#close-detail').addEventListener('click',()=>el.innerHTML='');
    i18n.apply(el);
    document.querySelector('#edit-status').addEventListener('change',async e=>{r.status=e.target.value;await writeReport(r);renderDashboard(document.querySelector('#status-filter').value)});
    document.querySelector('#save-notes').addEventListener('click',async()=>{r.notes=document.querySelector('#internal-notes').value;await writeReport(r);toast('Notes saved on this device.')});
    document.querySelector('#send-message').addEventListener('click',async()=>{const text=document.querySelector('#counselor-message').value.trim();if(!text)return toast('Write a message first.');r.messages.push({from:'counselor',text,at:new Date().toISOString()});await writeReport(r);renderCaseDetail(id);toast('Message saved to the anonymous thread.')});
    document.querySelectorAll('[data-evidence]').forEach(b=>b.addEventListener('click',()=>{const f=r.evidence[Number(b.dataset.evidence)];if(f?.blob){const url=URL.createObjectURL(f.blob);const win=window.open(url,'_blank','noopener');if(!win)toast('Allow pop-ups to view this image.');setTimeout(()=>URL.revokeObjectURL(url),60000)}else toast('Evidence preview is unavailable in this browser.') }));
  }

  function toast(message){const el=document.querySelector('#toast');if(!el)return;el.textContent=i18n.translate(message);el.classList.add('visible');setTimeout(()=>el.classList.remove('visible'),2800)}
  function quickExit(){document.querySelectorAll('form').forEach(f=>f.reset());preparedFiles=[];selectedType='';selectedPlaces=[];currentReport=null;try{sessionStorage.removeItem('safespace-draft')}catch{}history.replaceState({},'', routeUrl('/'));window.location.replace('https://www.google.com/');}
  function render(){const raw=location.pathname;const relative=raw.startsWith(APP_BASE)?raw.slice(APP_BASE.length):raw;const normalized=relative.split("/").filter(Boolean).join("/");const path=normalized?"/"+normalized:"/";currentRoute=path;if(path==="/check-status")return statusPage();if(path==="/admin")return adminPage();return home();}
  window.addEventListener('popstate',render);
  if('serviceWorker' in navigator && location.protocol.startsWith('http')) window.addEventListener('load',()=>navigator.serviceWorker.register(APP_BASE+'sw.js').catch(()=>{}));
  render();
})();
