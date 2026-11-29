(() => {
  'use strict';
  const assetBase=new URL('.',document.currentScript.src);
  const data=window.MW_CONTENT, pad=n=>String(n).padStart(2,'0');
  const days=document.querySelector('#calendar-days'),previous=document.querySelector('#previous-month'),next=document.querySelector('#next-month');
  const monthKey=(y,m)=>`${y}-${pad(m+1)}`,dateKey=(y,m,d)=>`${monthKey(y,m)}-${pad(d)}`;
  const actualMeetings=data.events.filter(event=>event.kind==='meeting');
  const meetingDays=window.MW_DATES.expandDays(actualMeetings);
  let selected=actualMeetings.at(-1)?.startDate||data.firstDay;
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
    image.src = new URL(photo.src, assetBase).href;
    image.alt = photo.alt || photo.caption || '';
    image.loading = 'lazy';
    image.decoding = 'async';
    if (photo.width) image.width = photo.width;
    if (photo.height) image.height = photo.height;
    figure.append(image);
    if (photo.caption) figure.append(make('figcaption', '', photo.caption));
    return figure;
  }
  function eventCard(event){
    const article=document.createElement('article');article.className=`story-entry ${event.kind}`;article.id=event.id;
    const date=document.createElement('time');date.dateTime=event.startDate;date.textContent=labelDate(event);date.className='story-date';
    const copy=document.createElement('div');copy.className='story-copy';
    const tag=document.createElement('span');tag.className='story-tag';tag.textContent=event.tag;
    const title=document.createElement('h4');title.textContent=event.title;
    const description=document.createElement('p');description.textContent=event.description;
    copy.append(tag, title, description);
    if (event.story?.length) {
      const story = make('div', 'event-story');
      for (const paragraph of event.story) story.append(make('p', '', paragraph));
      copy.append(story);
    }
    const photos = data.photos.filter(photo => photo.eventId === event.id);
    if (photos.length) {
      const album = make('div', 'event-album');
      album.append(...photos.map(photoFigure));
      copy.append(album);
    }
    copy.append(calendarJump(event.startDate, event.title));
    article.append(date, copy);
    return article;
  }
  function memoryCard(memory){
    const article=make('article','memory-card');article.id=memory.id;
    const top=make('div','memory-meta'),time=make('time','',shortDate(memory.date));time.dateTime=memory.date;top.append(time,make('span','','聊天原话节选'));
    article.append(top,make('h4','',memory.title),make('p','memory-note',memory.note));
    const quotes=make('div','dialogue');
    for(const line of memory.quotes){const bubble=make('blockquote',`bubble person-${line.who}`);bubble.append(make('span','speaker',`${line.who==='W'?'城昊 · W':'蔓蔓 · M'} · ${line.time}`),make('p','',line.text));quotes.append(bubble);}
    article.append(quotes,calendarJump(memory.date,memory.title));
    if (memory.relatedEvent) {
      const link = make('a', 'related-story', '读后来发生的故事');
      link.href = `#${memory.relatedEvent}`;
      article.append(link);
    }
    return article;
  }
  memories.months.forEach(monthInfo=>{
    const group=make('details','month-stories');group.id=`month-${monthInfo.key}`;
    const events=data.events.filter(e=>e.startDate.startsWith(monthInfo.key)),snippets=memories.items.filter(m=>m.date.startsWith(monthInfo.key));
    const summary=make('summary','month-heading'),number=make('span','month-number',monthInfo.key.slice(5));
    const copy=make('span','month-summary-copy');copy.append(make('span','month-title',monthInfo.title),make('span','month-description',monthInfo.note),make('span','month-counts',`${events.length} 段相聚与纪念 · ${snippets.length} 则聊天小事`));
    summary.append(number,copy,make('span','month-toggle','＋'));group.append(summary);
    const body = make('div', 'month-body');
    if (events.length) {
      const eventList = make('div', 'monthly-events');
      eventList.append(make('h3', 'collection-heading', '值得圈起来的日子'), ...events.map(eventCard));
      body.append(eventList);
    }
    if (snippets.length) {
      const snippetsList = make('div', 'memory-grid');
      snippetsList.append(...snippets.map(memoryCard));
      body.append(make('h3', 'collection-heading', '藏在聊天里的小事'), snippetsList);
    }
    group.append(body);
    timeline.append(group);
    group.addEventListener('toggle',()=>{group.querySelector('.month-toggle').textContent=group.open?'−':'＋';updateExpandButton();});
  });
  function updateExpandButton(){document.querySelector('#toggle-months').textContent=[...timeline.querySelectorAll('details')].every(d=>d.open)?'收起全部月份':'展开全部月份';}
  document.querySelector('#toggle-months').addEventListener('click',()=>{const groups=[...timeline.querySelectorAll('details')],open=!groups.every(d=>d.open);groups.forEach(d=>d.open=open);updateExpandButton();});
  function revealHash(){let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{return;}const target=document.getElementById(id);if(!target)return;const parent=target.closest('.month-stories');if(parent){parent.open=true;requestAnimationFrame(()=>target.scrollIntoView({behavior:scrollBehavior()}));}}
  window.addEventListener('hashchange',revealHash);
  document.addEventListener('click',event=>{const link=event.target.closest('a[href^="#"]');if(link&&link.hash===location.hash)revealHash();});
  revealHash();
  const findEvent=key=>data.events.find(event=>event.startDate<=key&&event.endDate>=key);
  const findMilestone=key=>data.milestones.find(item=>item.date===key);
  function showDetails(key){
    selected=key;const memory=memories.items.find(m=>m.date===key),event=findEvent(key),item=event||findMilestone(key)||(memory?{id:memory.id,title:memory.title,description:memory.note}:null);
    document.querySelector('#selected-date').textContent=formatDay(key);
    document.querySelector('#selected-title').textContent=item?.title||'这一天，还没有记下故事。';
    document.querySelector('#selected-description').textContent=event?.dayNotes?.[key]||item?.description||'这一天，留给以后补记。';
    const link=document.querySelector('#selected-link');link.hidden=!item;if(item)link.href=`#${item.id||item.chapter}`;
    days.querySelectorAll('button').forEach(button=>{const active=button.dataset.date===key;button.classList.toggle('is-selected',active);button.setAttribute('aria-pressed',String(active));});
    renderMap(key, item, memory);
  }
  const places=window.MW_PLACES;
  document.querySelector('#map-land').setAttribute('href',new URL('assets/asia-land.svg',assetBase).href);
  const svg=(tag,attributes,text)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attributes))node.setAttribute(k,v);if(text)node.textContent=text;return node;};
  const cities=document.querySelector('#map-cities');
  for(const id of ['beijing','hangzhou','xinjiang']){const p=places.places[id],[x,y]=places.project(p.lon,p.lat);cities.append(svg('circle',{cx:x,cy:y,r:3,class:'city-dot'}),svg('text',{x:x+10,y:y-22,class:'city-label'},p.name));}
  const {daysBetween, shiftDay} = window.MW_DATES;
  const [endYear, endMonth] = data.calendarEnd.split('-').map(Number);
  const timelineEnd = new Date(Date.UTC(endYear, endMonth, 0)).toISOString().slice(0, 10);
  const timelineRange = document.querySelector('#timeline-day');
  const timelineBack = document.querySelector('#timeline-back');
  const timelineForward = document.querySelector('#timeline-forward');
  const timelineLength = daysBetween(data.firstDay, timelineEnd);
  timelineRange.max = timelineLength;
  const monthStrip = document.querySelector('.timeline-months');

  function formatDay(date) {
    const [y, m, d] = date.split('-').map(Number);
    return `${y} 年 ${m} 月 ${d} 日`;
  }

  for (let m = Number(data.firstDay.slice(5, 7)); m <= Number(data.calendarEnd.slice(5)); m++) {
    const month = `${data.firstDay.slice(0, 4)}-${pad(m)}`;
    const date = month === data.firstDay.slice(0, 7) ? data.firstDay : `${month}-01`;
    const button = make('button', '', `${m}月`);
    button.type = 'button';
    button.dataset.mapMonth = month;
    button.addEventListener('click', () => selectDate(date));
    monthStrip.append(button);
  }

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
    if (!fact.exact) card.append(make('small', '', `最近一笔 · ${shortDate(fact.date)}`));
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
    const {W, M, together} = places.dayLocations(key, data.events);
    const dayDescription = item?.dayNotes?.[key] || item?.description || memory?.note;
    let notes = dayDescription ? [dayDescription] : [];
    if (together) {
      panel.replaceChildren(locationCard('M&W', '城昊和蔓蔓', W));
      markers.replaceChildren(mapMarker('M&W', W.place, true));
      if (!notes.length) notes = [...new Set([W.note, M.note])];
    } else {
      panel.replaceChildren(locationCard('W', '城昊', W), locationCard('M', '蔓蔓', M));
      const plotted = [W, M].filter(Boolean);
      if (W && M && W.place === M.place && W.exact !== M.exact) {
        const current = W.exact ? W : M;
        markers.replaceChildren(mapMarker(current.who, current.place, true));
      } else {
        const shareAnchor = W && M && W.place === M.place;
        markers.replaceChildren(...plotted.map(fact => mapMarker(fact.who, fact.place, fact.exact, shareAnchor ? (fact.who === 'W' ? -22 : 22) : 0)));
      }
      if (!notes.length) notes = [W, M].filter(fact => fact?.exact).map(fact => `${fact.who === 'W' ? '城昊' : '蔓蔓'} · ${fact.note}`);
    }
    const status = document.querySelector('#map-status');
    status.textContent = together ? '相聚 ♡' : W?.exact && M?.exact && W.place !== M.place ? '两地' : '';
    status.hidden = !status.textContent;
    document.querySelector('#map-journal').textContent = notes.join('\n') || '这一天，留给以后补记。';
    document.querySelector('#map-description').textContent = together
      ? `M&W 在${places.places[W.place].name}相聚`
      : [W, M].map((fact, i) => `${i ? '蔓蔓' : '城昊'} · ${fact ? places.places[fact.place].name + (fact.exact ? '' : '（最近一笔）') : '待补记'}`).join('，');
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
    previous.disabled=monthKey(year,month)<=data.calendarStart;next.disabled=monthKey(year,month)>=data.calendarEnd;days.replaceChildren();
    const offset=(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7,length=new Date(Date.UTC(year,month+1,0)).getUTCDate();
    for(let i=0;i<offset;i++){const spacer=document.createElement('span');spacer.setAttribute('aria-hidden','true');days.append(spacer);}
    for(let day=1;day<=length;day++){
      const key=dateKey(year,month,day),event=findEvent(key),item=event||findMilestone(key)||memories.items.find(memory=>memory.date===key),button=document.createElement('button');button.type='button';button.textContent=day;button.dataset.date=key;
      if(event?.kind==='meeting')button.classList.add('is-meeting');else if(item)button.classList.add('is-milestone');
      button.disabled = key < data.firstDay;
      button.setAttribute('aria-label',`${year}年${month+1}月${day}日${event?.kind==='meeting'?', 相聚':''}${item?', '+item.title:''}`);button.addEventListener('click',()=>showDetails(key));days.append(button);
    }
    showDetails(selected);
  }
  function changeMonth(delta){
    const date=new Date(Date.UTC(year,month+delta,1));year=date.getUTCFullYear();month=date.getUTCMonth();
    const prefix=monthKey(year,month),firstDay=`${prefix}-01`;
    selected=findEvent(firstDay)?firstDay:data.events.find(event=>event.startDate.startsWith(prefix))?.startDate||data.milestones.find(item=>item.date.startsWith(prefix))?.date||firstDay;render();
  }
  previous.addEventListener('click',()=>changeMonth(-1));next.addEventListener('click',()=>changeMonth(1));render();
  const galleryPhotos = data.photos.filter(photo => !photo.eventId);
  if (galleryPhotos.length) {
    document.querySelector('#photo-grid').append(...galleryPhotos.map(photoFigure));
    document.querySelector('#photos').hidden = false;
  }
})();
