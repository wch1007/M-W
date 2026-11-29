(() => {
  'use strict';
  // Regional anchors are illustrative, not GPS locations or travel routes.
  const places={
    beijing:{name:'北京',lon:116.4,lat:39.9},
    hangzhou:{name:'杭州',lon:120.16,lat:30.27},
    shaoxing:{name:'绍兴',lon:120.58,lat:30.00},
    jingdezhen:{name:'景德镇',lon:117.18,lat:29.27},
    chengdu:{name:'成都及广汉',lon:104.07,lat:30.67,regional:true},
    xinjiang:{name:'新疆',lon:84.5,lat:44,regional:true},
    korla:{name:'新疆 · 库尔勒',lon:86.17,lat:41.72},
    innerMongolia:{name:'内蒙古',lon:115.5,lat:43.5,regional:true},
    jinan:{name:'济南',lon:117.12,lat:36.65},
    busan:{name:'韩国 · 釜山',lon:129.08,lat:35.18},
    seoul:{name:'韩国 · 首尔',lon:126.98,lat:37.57}
  };
  const firstDay = '2026-05-18';
  const chinaDay = (now = Date.now()) => new Date(now + 8 * 3600000).toISOString().slice(0, 10);
  // The place is the end-of-day destination. Unlisted days use the couple's home cities.
  const stays = {
    W: [
      ['06-12','06-21','xinjiang'], ['08-28','08-29','beijing'],
      ['09-24','09-26','beijing'], ['10-05','10-06','jingdezhen'],
      ['10-23','10-24','chengdu'], ['11-15','11-16','shaoxing'], ['11-20','11-21','beijing']
    ],
    M: [
      ['06-17','06-17','korla'], ['07-11','07-11','innerMongolia'],
      ['07-17','07-18','hangzhou'], ['07-31','08-01','hangzhou'], ['08-07','08-08','jinan'],
      ['09-05','09-06','busan'], ['09-07','09-07','seoul'], ['09-09','09-09','korla'],
      ['09-10','09-24','xinjiang'], ['10-05','10-06','jingdezhen'], ['10-07','10-07','hangzhou'],
      ['10-13','10-22','xinjiang'], ['10-23','10-24','chengdu'], ['10-25','11-01','xinjiang']
    ]
  };
  const routes = {
    W: {
      '06-12':'北京 → 新疆', '06-22':'新疆 → 北京', '07-09':'北京 → 杭州',
      '08-28':'杭州 → 北京', '08-30':'北京 → 杭州', '09-27':'北京 → 杭州',
      '10-05':'杭州 → 景德镇', '10-07':'景德镇 → 杭州', '10-23':'杭州 → 成都',
      '10-25':'成都 → 杭州', '11-20':'杭州 → 北京', '11-22':'北京 → 杭州'
    },
    M: {
      '06-17':'北京 → 库尔勒', '06-18':'库尔勒 → 北京', '07-11':'北京 → 内蒙古',
      '07-12':'内蒙古 → 北京', '07-17':'北京 → 杭州', '07-19':'杭州 → 北京',
      '07-31':'北京 → 杭州', '08-02':'杭州 → 北京', '08-07':'北京 → 济南',
      '08-09':'济南 → 北京', '09-05':'北京 → 釜山', '09-08':'首尔 → 北京',
      '09-09':'北京 → 库尔勒', '09-25':'新疆 → 北京', '10-05':'北京 → 景德镇',
      '10-07':'景德镇 → 杭州', '10-08':'杭州 → 北京', '10-13':'北京 → 新疆',
      '10-23':'新疆 → 成都', '10-25':'成都 → 新疆'
    }
  };
  const notes = {
    '06-15':'我在那拉提，想把路上的风景也分给你。',
    '06-17':'我在新疆旅行，你出差到了库尔勒。今晚聊天，才发现我俩都在新疆。',
    '06-21':'今天从巴音布鲁克一路开到乌鲁木齐。回北京的第一站，想去见你。',
    '07-08':'明天就要去杭州了。今天我们的位置，还能写在同一个“北京”下面。',
    '07-09':'今天我到了杭州。以后想见你，要多看一眼车票了。',
    '07-11':'你去内蒙古看草原，我在杭州等着看你眼里的夏天。',
    '07-12':'晚上你回了北京，草原的风也算跟着你来过我们的聊天框。',
    '07-19':'你从杭州回北京。灵山那天的小风扇，好像还在手边。',
    '08-07':'这个周末，你把地图上的小白狗挪到了济南。',
    '08-09':'你晚上从济南回了北京。小白狗，到家啦。',
    '09-05':'一大早，你就从北京去了釜山。',
    '09-07':'今天你到了首尔汝矣岛，我跟着你的消息逛韩国。',
    '09-08':'晚上等到你的那句“我到家啦”。',
    '09-11':'杭州下着雨，我惦记着飞盘，也惦记着在新疆的你。',
    '09-24':'中秋前一天，我的位置暂记北京，你还在新疆。团圆饭留给明天。',
    '09-30':'你挤北京的早高峰，我在杭州读你的地铁见闻。',
    '10-08':'今天下午你从杭州回北京。你挑的小蛋糕，昨天我们还在一起分着吃。',
    '11-01':'你这趟新疆出差的最后一天。明天，两只小狗又回到北京和杭州。',
    '11-17':'比赛告一段落，我又回到了杭州。'
  };
  function locate(who, date, events, today = chinaDay()) {
    if (date < firstDay || date > today) return null;
    const md = date.slice(5);
    const recordedYear = date.startsWith('2026-');
    const stay = recordedYear && stays[who].find(([start, end]) => start <= md && md <= end);
    const place = stay ? stay[2] : who === 'W' && date >= '2026-07-09' ? 'hangzhou' : 'beijing';
    const tentative = recordedYear && ((who === 'W' && md === '09-24') || (who === 'M' && md === '09-06'));
    return {who, date, place, tentative, route: recordedYear ? routes[who][md] : undefined};
  }
  function dayLocations(date, events, today = chinaDay()) {
    const W = locate('W', date, events, today), M = locate('M', date, events, today);
    const together = Boolean(W && M && events.some(e => e.kind === 'meeting' && e.startDate <= date && date <= e.endDate));
    const note = date.startsWith('2026-') && W ? notes[date.slice(5)] : '';
    return {W, M, together, note};
  }
  window.MW_PLACES={places,chinaDay,locate,dayLocations,project:(lon,lat)=>[(lon-72)/65*720,(54-lat)/36*400]};
})();
