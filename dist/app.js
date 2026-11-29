(() => {
  'use strict';
  const assetBase=new URL('.',document.currentScript.src);
  const data=window.MW_CONTENT, pad=n=>String(n).padStart(2,'0');
  const days=document.querySelector('#calendar-days'),previous=document.querySelector('#previous-month'),next=document.querySelector('#next-month');
  const monthKey=(y,m)=>`${y}-${pad(m+1)}`,dateKey=(y,m,d)=>`${monthKey(y,m)}-${pad(d)}`;
  const actualMeetings=data.events.filter(event=>event.kind==='meeting');
  const meetingDays=window.MW_DATES.expandDays(actualMeetings);
  const places = window.MW_PLACES;
  let timelineEnd = places.chinaDay();
  let selected = timelineEnd;
  let [year,month]=selected.split('-').map(Number);month-=1;
  document.querySelector('#meeting-count').textContent=meetingDays.size;
  document.querySelector('#story-count').textContent=data.events.length;
  function updateTimer(){const elapsed=window.MW_DATES.elapsed(data.firstDay);for(const part of ['days','hours','minutes','seconds'])document.querySelector(`#together-${part}`).textContent=part==='days'?elapsed[part]:pad(elapsed[part]);}
  updateTimer();setInterval(updateTimer,1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateTimer();});
  const shortDate=date=>date.slice(5).replace('-','.');
  const labelDate=event=>event.startDate===event.endDate?shortDate(event.startDate):`${shortDate(event.startDate)} — ${shortDate(event.endDate)}`;
  const memories=window.MW_MEMORIES;
  document.querySelector('#memory-count').textContent=memories.items.length;
  const timeline=document.querySelector('#story-timeline');
  const make=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node;};
  const scrollBehavior=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  let activeStory = null;

  function updateStory(card, expanded) {
    const button = card.querySelector('.story-trigger');
    const body = card.querySelector('.story-panel');
    if (!expanded && body.contains(document.activeElement)) button.focus({preventScroll: true});
    button.setAttribute('aria-expanded', String(expanded));
    card.querySelector('.story-indicator').textContent = expanded ? '−' : '+';
    body.hidden = !expanded;
    card.classList.toggle('is-reading', expanded);
  }

  function selectStory(card, anchor = false) {
    if (card === activeStory) return;
    const top = anchor && card ? card.getBoundingClientRect().top : null;
    if (activeStory) updateStory(activeStory, false);
    activeStory = card;
    if (card) updateStory(card, true);
    // Keep the clicked heading under the pointer when a long previous page folds away.
    if (top !== null && top >= 0 && top < window.innerHeight) {
      const shift = card.getBoundingClientRect().top - top;
      if (Math.abs(shift) > 1) window.scrollBy({top: shift, behavior: 'instant'});
    }
  }
  function selectDate(key,scroll=false){
    if (key < data.firstDay || key > timelineEnd) return;
    const [nextYear, nextMonth] = key.split('-').map(Number);
    if (year === nextYear && month === nextMonth - 1) {
      showDetails(key);
    } else {
      selected = key;
      year = nextYear;
      month = nextMonth - 1;
      render();
    }
    if(scroll){document.querySelector('#calendar').scrollIntoView({behavior:scrollBehavior()});days.querySelector(`[data-date="${selected}"]`)?.focus({preventScroll:true});}
  }
  function calendarJump(date,title){
    const button=make('button','story-calendar-link','在日历和地图里看看 ↗');button.type='button';button.setAttribute('aria-label',`在日历和地图里查看${title}`);
    button.addEventListener('click',()=>selectDate(date,true));return button;
  }
  function photoFigure(photo) {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = new URL(photo.preview || photo.src, assetBase).href;
    image.alt = photo.alt || photo.caption || '';
    image.loading = 'lazy';
    image.decoding = 'async';
    if (photo.width) image.width = photo.width;
    if (photo.height) image.height = photo.height;
    if (photo.zoom) {
      const fullSize = make('a', 'photo-original');
      fullSize.href = new URL(photo.src, assetBase).href;
      fullSize.target = '_blank';
      fullSize.rel = 'noopener';
      fullSize.setAttribute('aria-label', '放大' + photo.caption);
      fullSize.append(image);
      figure.append(fullSize);
    } else figure.append(image);
    if (photo.caption) figure.append(make('figcaption', '', photo.caption));
    if (photo.zoom) {
      const link = make('a', 'photo-enlarge', '查看信纸大图');
      link.href = new URL(photo.src, assetBase).href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('aria-label', '查看大图 · ' + photo.caption);
      figure.append(link);
    }
    return figure;
  }
  function photoAlbum(photos, title) {
    const album = make('div', 'event-album');
    if (photos.length === 1) {
      album.append(photoFigure(photos[0]));
      return album;
    }
    album.classList.add('is-carousel');
    const track = make('div', 'album-track');
    track.tabIndex = 0;
    track.setAttribute('role', 'region');
    track.setAttribute('aria-label', title + '的照片，可横向滑动');
    const frames = photos.map(photoFigure);
    track.append(...frames);

    const controls = make('div', 'album-controls');
    const indicator = make('span', 'album-index');
    const back = make('button', 'album-step', '‹');
    const forward = make('button', 'album-step', '›');
    back.type = forward.type = 'button';
    back.setAttribute('aria-label', '上一张照片');
    forward.setAttribute('aria-label', '下一张照片');
    controls.append(back, indicator, forward);
    album.append(track, controls);

    let index = 0;
    function updateControls() {
      indicator.textContent = (index + 1) + ' / ' + frames.length;
      back.disabled = index === 0;
      forward.disabled = index === frames.length - 1;
    }
    function move(delta) {
      index = Math.max(0, Math.min(frames.length - 1, index + delta));
      track.scrollTo({left: frames[index].offsetLeft - frames[0].offsetLeft, behavior: scrollBehavior()});
      updateControls();
    }
    track.addEventListener('scroll', () => {
      const start = frames[0].offsetLeft;
      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) {
        index = frames.length - 1;
      } else {
        index = frames.reduce((best, frame, i) =>
          Math.abs(frame.offsetLeft - start - track.scrollLeft) < Math.abs(frames[best].offsetLeft - start - track.scrollLeft) ? i : best, 0);
      }
      updateControls();
    }, {passive: true});
    back.addEventListener('click', () => move(-1));
    forward.addEventListener('click', () => move(1));
    track.addEventListener('keydown', event => {
      if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    updateControls();
    return album;
  }

  function storyCard({id, className, date, title, description, label, tag}) {
    const article = make('article', className + ' story-sheet');
    article.id = id;
    const heading = make('h4', 'story-heading');
    const button = make('button', 'story-trigger');
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', id + '-body');
    button.setAttribute('aria-labelledby', id + '-title');
    const stamp = make('time', 'story-date', label);
    stamp.dateTime = date;
    const titleNode = make('span', 'story-sheet-title', title);
    titleNode.id = id + '-title';
    const summary = make('span', 'story-sheet-summary');
    summary.append(make('span', 'story-tag', tag), titleNode);
    if (description) summary.append(make('span', 'story-teaser', description));
    const icon = make('span', 'story-indicator', '+');
    icon.setAttribute('aria-hidden', 'true');
    button.append(stamp, summary, icon);
    heading.append(button);
    const body = make('div', 'story-panel');
    body.id = id + '-body';
    body.hidden = true;
    article.append(heading, body);
    button.addEventListener('click', () => selectStory(activeStory === article ? null : article, true));
    return {article, body};
  }
  function letterEnvelope(event, photos) {
    const letter = make('details', 'keepsake-letter');
    const summary = make('summary', 'envelope-handle');
    const drawing = make('span', 'paper-envelope');
    drawing.setAttribute('aria-hidden', 'true');
    drawing.append(make('span', 'folded-note'), make('span', 'envelope-pocket'), make('span', 'envelope-flap'), make('span', 'wax-seal', '蔓'));
    const label = make('span', 'envelope-label');
    label.append(make('span', 'envelope-addressee', '城昊亲启'), make('span', 'open-letter-text', '拆开信封，读蔓蔓的信'), make('span', 'close-letter-text', '合上信封'));
    summary.append(drawing, label);
    const inside = make('div', 'letter-spread');
    const excerpts = make('div', 'letter-excerpts');
    excerpts.append(make('h5', '', '蔓蔓的信 · 原话节选'));
    for (const line of event.letterQuotes) excerpts.append(make('blockquote', '', line));
    inside.append(excerpts, photoAlbum(photos, event.title));
    letter.append(summary, inside);
    return letter;
  }
  const dogScenes = {
    flowers:'flowers', qixi:'flowers', graduation:'graduation', 'graduation-photos':'graduation',
    'july-video-call':'call', 'september-recovery':'call', jingdezhen:'pottery',
    'ceramics-arrival':'pottery', 'october-birthday':'birthday', 'beijing-november':'cards'
  };
  function eventCard(event){
    const {article, body} = storyCard({
      ...event, className: 'story-entry ' + event.kind, date: event.startDate, label: labelDate(event)
    });
    if (dogScenes[event.id]) {
      const sticker = make('img', 'story-dog-sticker');
      sticker.alt = '';
      sticker.loading = 'lazy';
      sticker.src = new URL('assets/stickers/dogs-' + dogScenes[event.id] + '.webp?v=ink-pups', assetBase).href;
      article.querySelector('.story-sheet-summary').prepend(sticker);
    }
    const photos = data.photos.filter(photo => photo.eventId === event.id);
    const writing = make('div', 'event-writing');
    if (event.story?.length) {
      const story = make('div', 'event-story');
      for (const paragraph of event.story) story.append(make('p', '', paragraph));
      writing.append(story);
    } else if (photos.length) {
      writing.append(make('p', 'photo-note', event.description));
      article.classList.add('caption-in-body');
    }
    if (writing.childElementCount) body.append(writing);
    if (event.letterQuotes?.length) {
      body.append(letterEnvelope(event, photos));
    } else if (photos.length) {
      body.classList.add('illustrated-story');
      body.append(photoAlbum(photos, event.title));
    }
    body.append(calendarJump(event.startDate, event.title));
    return article;
  }
  function memoryCard(memory, showNote = true){
    const {article, body} = storyCard({
      ...memory, className: 'memory-card', label: shortDate(memory.date), description: showNote ? memory.note : '', tag: '聊天原话节选'
    });
    const quotes=make('div','dialogue');
    for(const line of memory.quotes){const bubble=make('blockquote',`bubble person-${line.who}`);bubble.append(make('span','speaker',`${line.who==='W'?'城昊 · W':'蔓蔓 · M'} · ${line.time}`),make('p','',line.text));quotes.append(bubble);}
    body.append(quotes,calendarJump(memory.date,memory.title));
    if (memory.relatedEvent) {
      const link = make('a', 'related-story', '翻到相关日记');
      link.href = `#${memory.relatedEvent}`;
      body.append(link);
    }
    return article;
  }
  memories.months.forEach(monthInfo=>{
    const group=make('details','month-stories');group.id=`month-${monthInfo.key}`;
    const events=data.events.filter(e=>e.startDate.startsWith(monthInfo.key)),snippets=memories.items.filter(m=>m.date.startsWith(monthInfo.key));
    const summary=make('summary','month-heading'),number=make('span','month-number',monthInfo.key.slice(5));
    const copy=make('span','month-summary-copy');copy.append(make('span','month-title',monthInfo.title),make('span','month-description',monthInfo.note),make('span','month-counts',`${events.length} 段相聚与纪念 · ${snippets.length} 则聊天小事`));
    const sticker = make('span', 'month-sticker');
    sticker.setAttribute('aria-hidden', 'true');
    summary.append(number,copy,sticker,make('span','month-toggle','＋'));group.append(summary);
    const body = make('div', 'month-body');
    // A visit spanning two months has one story and an entry point in each month.
    const visits = data.events.filter(e => e.startDate.slice(0,7) <= monthInfo.key && e.endDate.slice(0,7) >= monthInfo.key);
    const entries = new Map(visits.map(visit => [visit.startDate, {visit, notes: []}]));
    for (const memory of snippets) {
      const visit = visits.find(e => e.startDate <= memory.date && memory.date <= e.endDate);
      const key = visit?.startDate || memory.date;
      if (!entries.has(key)) entries.set(key, {notes: []});
      entries.get(key).notes.push(memory);
    }
    for (const [date, {visit, notes}] of [...entries].sort(([a], [b]) => a.localeCompare(b))) {
      const day = make('div', 'journal-day');
      if (visit?.startDate.startsWith(monthInfo.key)) {
        day.append(eventCard(visit));
      } else if (visit) {
        const link = make('a', 'related-story', labelDate(visit) + ' · ' + visit.title);
        link.href = '#' + visit.id;
        day.append(link);
      } else {
        const intro = make('div', 'day-caption');
        const stamp = make('time', '', shortDate(date));
        stamp.dateTime = date;
        intro.append(stamp, make('p', '', notes[0].note));
        day.append(intro);
      }
      if (notes.length) {
        const bundle = make('div', 'chat-slips');
        bundle.append(make('h3', 'slip-label', '藏在聊天里的小事'));
        for (const [i, memory] of notes.entries()) bundle.append(memoryCard(memory, !!visit || i > 0));
        day.append(bundle);
      }
      body.append(day);
    }
    group.append(body);
    timeline.append(group);
    group.addEventListener('toggle',()=>{
      group.querySelector('.month-toggle').textContent=group.open?'−':'＋';
      if (!group.open && activeStory && group.contains(activeStory)) selectStory(null);
      updateExpandButton();
    });
  });
  function updateExpandButton(){document.querySelector('#toggle-months').textContent=[...timeline.querySelectorAll('.month-stories')].every(d=>d.open)?'收起全部月份':'展开全部月份';}
  document.querySelector('#toggle-months').addEventListener('click',()=>{const groups=[...timeline.querySelectorAll('.month-stories')],open=!groups.every(d=>d.open);groups.forEach(d=>d.open=open);updateExpandButton();});
  function revealHash(){
    let id;
    try {id=decodeURIComponent(location.hash.slice(1));} catch {return;}
    const previousId = {'family-dinner':'beijing-november', 'our-city':'meet-dad', 'hangzhou-again':'august-hangzhou'};
    const target=document.getElementById(id) || document.getElementById(previousId[id]);
    if (!target) return;
    const month=target.closest('.month-stories');
    if (!month) return;
    month.open=true;
    const card=target.closest('.story-sheet');
    if (card) selectStory(card);
    target.scrollIntoView({behavior:'instant',block:'start'});
  }
  window.addEventListener('hashchange',revealHash);
  document.addEventListener('click',event=>{const link=event.target.closest('a[href^="#"]');if(link&&link.hash===location.hash)revealHash();});
  if (!document.querySelector('#opening[open]')) revealHash();
  const findEvent=key=>data.events.find(event=>event.startDate<=key&&event.endDate>=key);
  const findMilestone=key=>data.milestones.find(item=>item.date===key);
  function showDetails(key){
    selected=key;const memory=memories.items.find(m=>m.date===key),event=findEvent(key),item=event||findMilestone(key)||(memory?{id:memory.id,title:memory.title,description:memory.note}:null);
    document.querySelector('#selected-date').textContent=formatDay(key);
    const {W, M, note} = places.dayLocations(key, data.events);
    const placeLine = W && M ? '我在' + places.places[W.place].name + (W.tentative ? '（暂记）' : '') + '，你在' + places.places[M.place].name + (M.tentative ? '（暂记）' : '') + '。' : '';
    document.querySelector('#selected-title').textContent=item?.title || (note ? '这一天的行程' : '我们这一天');
    document.querySelector('#selected-description').textContent=event?.dayNotes?.[key]||item?.description||note||placeLine;
    const link=document.querySelector('#selected-link');link.hidden=!item;if(item)link.href=`#${item.id||item.chapter}`;
    days.querySelectorAll('button').forEach(button=>{const active=button.dataset.date===key;button.classList.toggle('is-selected',active);button.setAttribute('aria-pressed',String(active));});
    renderMap(key, item, memory);
  }
  document.querySelector('#map-land').setAttribute('href',new URL('assets/asia-land.svg',assetBase).href);
  const svg=(tag,attributes,text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attributes))node.setAttribute(k,v);if(text)node.textContent=text;return node;};
  const cities=document.querySelector('#map-cities');
  for(const id of ['beijing','hangzhou','xinjiang']){const p=places.places[id],[x,y]=places.project(p.lon,p.lat);cities.append(svg('circle',{cx:x,cy:y,r:3,class:'city-dot'}),svg('text',{x:x+10,y:y-22,class:'city-label'},p.name));}
  const {daysBetween, shiftDay} = window.MW_DATES;
  const timelineRange = document.querySelector('#timeline-day');
  const timelineBack = document.querySelector('#timeline-back');
  const timelineForward = document.querySelector('#timeline-forward');
  let timelineLength;
  const monthStrip = document.querySelector('.timeline-months');

  function formatDay(date) {
    const [y, m, d] = date.split('-').map(Number);
    return `${y} 年 ${m} 月 ${d} 日`;
  }

  function updateDateRange() {
    timelineEnd = places.chinaDay();
    timelineLength = daysBetween(data.firstDay, timelineEnd);
    timelineRange.max = timelineLength;
    document.querySelector('#location-date').max = timelineEnd;
    monthStrip.replaceChildren();
    for (let date = data.firstDay; date <= timelineEnd;) {
      const first = date, month = date.slice(0, 7);
      const button = make('button', '', Number(month.slice(5)) + '月');
      button.type = 'button';
      button.dataset.mapMonth = month;
      button.addEventListener('click', () => selectDate(first));
      monthStrip.append(button);
      date = shiftDay(month + '-28', 4).slice(0, 7) + '-01';
    }
  }
  updateDateRange();
  function checkNewDay() {
    if (places.chinaDay() === timelineEnd) return;
    updateDateRange();
    render();
  }
  setInterval(checkNewDay, 60000);
  document.addEventListener('visibilitychange', checkNewDay);

  function mapMarker(label, placeId, exact, separation = 0) {
    const place = places.places[placeId];
    const [x, y] = places.project(place.lon, place.lat);
    const group = svg('g', {class: `map-person marker-${label === 'M&W' ? 'both' : label}${exact ? '' : ' stale'}`, transform: `translate(${x + separation} ${y})`});
    if (label === 'M&W') {
      group.append(svg('rect', {x: -41, y: -20, width: 82, height: 40, rx: 18}));
    } else {
      group.append(svg('circle', {r: 19}));
    }
    group.append(svg('text', {y: 7, 'text-anchor': 'middle'}, label));
    if (separation <= 0 && !['beijing', 'hangzhou', 'xinjiang'].includes(placeId)) {
      const labelLeft = x > 580;
      const labelOffset = label === 'M&W' ? 46 : 25;
      group.append(svg('text', {x: labelLeft ? -labelOffset : labelOffset, y: -15, 'text-anchor': labelLeft ? 'end' : 'start', class: 'extra-city-label'}, place.name));
    }
    return group;
  }

  function locationCard(label, name, fact) {
    const card = make('div', 'journal-location');
    card.append(make('span', `journal-initial journal-${label === 'M&W' ? 'both' : label}`, label), make('span', 'journal-name', name));
    if (!fact) {
      card.append(make('strong', '', '待补记'));
      return card;
    }
    card.append(make('strong', '', places.places[fact.place].name));
    if (fact.tentative) card.append(make('small', '', '暂记'));
    if (fact.route) card.append(make('small', 'journal-route', fact.route));
    return card;
  }

  function renderMap(key, item, memory) {
    const offset = daysBetween(data.firstDay, key);
    timelineRange.value = offset;
    timelineRange.style.setProperty('--progress', `${offset * 100 / timelineLength}%`);
    timelineRange.setAttribute('aria-valuetext', formatDay(key));
    timelineBack.disabled = offset === 0;
    timelineForward.disabled = offset === timelineLength;
    for (const button of monthStrip.children) {
      button.setAttribute('aria-pressed', String(button.dataset.mapMonth === key.slice(0, 7)));
    }
    document.querySelector('#location-date').value = key;
    const label = document.querySelector('#map-day-label');
    label.dateTime = key;
    label.textContent = formatDay(key);

    const panel = document.querySelector('#location-people');
    const markers = document.querySelector('#map-positions');
    const {W, M, together, note} = places.dayLocations(key, data.events);
    const shared = together && W.place === M.place;
    if (shared) {
      const common = locationCard('M&W', '城昊和蔓蔓', {...W, route: null});
      for (const fact of [W, M]) {
        if (fact.route) common.append(make('small', 'journal-route', (fact.who === 'W' ? '我：' : '你：') + fact.route));
      }
      panel.replaceChildren(common);
      markers.replaceChildren(mapMarker('M&W', W.place, true));
    } else {
      panel.replaceChildren(locationCard('W', '城昊', W), locationCard('M', '蔓蔓', M));
      const sameCity = W && M && W.place === M.place;
      markers.replaceChildren(...[W,M].filter(Boolean).map(f => mapMarker(f.who, f.place, !f.tentative, sameCity ? (f.who === 'W' ? -22 : 22) : 0)));
    }
    const status = document.querySelector('#map-status');
    status.textContent = together ? (shared ? '相聚 ♡' : '相聚后返程 ♡') : W && M ? (W.place === M.place ? '同城' : '两地') : '';
    status.hidden = !status.textContent;
    const dayDescription = item?.dayNotes?.[key] || item?.description || memory?.note;
    document.querySelector('#map-journal').textContent = [dayDescription, note].filter(Boolean).join('\n') ||
      (W && M ? (W.place === M.place ? '今天，我们在同一座城。' : '我在' + places.places[W.place].name + '，你在' + places.places[M.place].name + (M.tentative ? '（暂记）' : '') + '。') : '');
    document.querySelector('#map-description').textContent = status.textContent + '，' + [W,M].filter(Boolean).map(f =>
      (f.who === 'W' ? '城昊' : '蔓蔓') + ' · ' + (f.route || places.places[f.place].name) + (f.tentative ? '（暂记）' : '')).join('，');
    const link = document.querySelector('#map-story-link');
    link.hidden = !item;
    if (item) link.href = `#${item.id || item.chapter}`;
  }

  timelineRange.addEventListener('input', () => selectDate(shiftDay(data.firstDay, Number(timelineRange.value))));
  timelineBack.addEventListener('click', () => selectDate(shiftDay(selected, -1)));
  timelineForward.addEventListener('click', () => selectDate(shiftDay(selected, 1)));
  document.querySelector('#location-date').addEventListener('change', event => {
    if (event.target.value && event.target.checkValidity()) selectDate(event.target.value);
  });
  function render(){
    document.querySelector('#month-label').textContent=`${year} 年 ${month+1} 月`;
    previous.disabled=monthKey(year,month)<=data.calendarStart;next.disabled=monthKey(year,month)>=timelineEnd.slice(0,7);days.replaceChildren();
    const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7,length=new Date(Date.UTC(year,month+1,0)).getUTCDate();
    for(let i=0;i<offset;i++){const spacer=document.createElement('span');spacer.setAttribute('aria-hidden','true');days.append(spacer);}
    for(let day=1;day<=length;day++){
      const key=dateKey(year,month,day),event=findEvent(key),item=event||findMilestone(key)||memories.items.find(memory=>memory.date===key),button=document.createElement('button');button.type='button';button.textContent=day;button.dataset.date=key;
      if(event?.kind==='meeting')button.classList.add('is-meeting');else if(item)button.classList.add('is-milestone');
      button.disabled = key < data.firstDay || key > timelineEnd;
      button.setAttribute('aria-label',`${year}年${month+1}月${day}日${event?.kind==='meeting'?', 相聚':''}${item?', '+item.title:''}`);button.addEventListener('click',()=>showDetails(key));days.append(button);
    }
    showDetails(selected);
  }
  function changeMonth(delta){
    const date=new Date(Date.UTC(year,month+delta,1));year=date.getUTCFullYear();month=date.getUTCMonth();
    const prefix=monthKey(year,month),firstDay=`${prefix}-01`;
    selected=findEvent(firstDay)?firstDay:data.events.find(event=>event.startDate.startsWith(prefix))?.startDate||data.milestones.find(item=>item.date.startsWith(prefix))?.date||firstDay;
    if (selected > timelineEnd) selected = timelineEnd;
    render();
  }
  previous.addEventListener('click',()=>changeMonth(-1));next.addEventListener('click',()=>changeMonth(1));render();
  const galleryPhotos = data.photos.filter(photo => !photo.eventId);
  if (galleryPhotos.length) {
    document.querySelector('#photo-grid').append(...galleryPhotos.map(photoFigure));
    document.querySelector('#photos').hidden = false;
  }
})();
