(() => {
  const highlightedStates = new Set(['CA','CO','FL','GA','IL','IN','MA','MD','NJ','NV','NY','OH','PA','TX','WI']);
  const fipsToCode = {
    '01':'AL','02':'AK','04':'AZ','05':'AR','06':'CA','08':'CO','09':'CT','10':'DE','11':'DC','12':'FL','13':'GA','15':'HI','16':'ID','17':'IL','18':'IN','19':'IA','20':'KS','21':'KY','22':'LA','23':'ME','24':'MD','25':'MA','26':'MI','27':'MN','28':'MS','29':'MO','30':'MT','31':'NE','32':'NV','33':'NH','34':'NJ','35':'NM','36':'NY','37':'NC','38':'ND','39':'OH','40':'OK','41':'OR','42':'PA','44':'RI','45':'SC','46':'SD','47':'TN','48':'TX','49':'UT','50':'VT','51':'VA','53':'WA','54':'WV','55':'WI','56':'WY'
  };
  const cities = [
    ['Los Angeles','CA',-118.2437,34.0522],['San Diego','CA',-117.1611,32.7157],['San Francisco','CA',-122.4194,37.7749],['Sacramento','CA',-121.4944,38.5816],
    ['Denver','CO',-104.9903,39.7392],['Colorado Springs','CO',-104.8214,38.8339],
    ['Tampa','FL',-82.4572,27.9506],['Orlando','FL',-81.3792,28.5383],['Miami','FL',-80.1918,25.7617],['Jacksonville','FL',-81.6557,30.3322],
    ['Atlanta','GA',-84.3880,33.7490],['Chicago','IL',-87.6298,41.8781],['Indianapolis','IN',-86.1581,39.7684],['Boston','MA',-71.0589,42.3601],['Baltimore','MD',-76.6122,39.2904],['Newark','NJ',-74.1724,40.7357],
    ['Reno','NV',-119.8138,39.5296],['Las Vegas','NV',-115.1398,36.1699],['New York City','NY',-74.0060,40.7128],['Buffalo','NY',-78.8784,42.8864],
    ['Columbus','OH',-82.9988,39.9612],['Cleveland','OH',-81.6944,41.4993],['Cincinnati','OH',-84.5120,39.1031],['Philadelphia','PA',-75.1652,39.9526],['Pittsburgh','PA',-79.9959,40.4406],
    ['San Antonio','TX',-98.4936,29.4241],['Dallas','TX',-96.7970,32.7767],['Houston','TX',-95.3698,29.7604],['Austin','TX',-97.7431,30.2672],['Madison','WI',-89.4012,43.0731],['Milwaukee','WI',-87.9065,43.0389]
  ].map(([name,state,lon,lat]) => ({name,state,lon,lat}));

  const container = document.getElementById('project-map');
  const count = document.getElementById('state-count');
  if (!container || !window.d3 || !window.topojson) return;
  if (count) count.textContent = highlightedStates.size;

  const width = 980, height = 610;
  const svg = d3.select(container).html('').append('svg')
    .attr('viewBox', `0 0 ${width} ${height}`)
    .attr('role','img')
    .attr('aria-labelledby','map-title map-description');
  svg.append('title').attr('id','map-title').text('PROFiiT project experience and major markets');
  svg.append('desc').attr('id','map-description').text(`${highlightedStates.size} states with project experience and ${cities.length} major market locations. Focus or tap a pin to read its city.`);
  const defs = svg.append('defs');
  const glow = defs.append('filter').attr('id','pin-glow').attr('x','-140%').attr('y','-140%').attr('width','380%').attr('height','380%');
  glow.append('feGaussianBlur').attr('stdDeviation','4.5').attr('result','blur');
  glow.append('feFlood').attr('flood-color','#ff6a22').attr('flood-opacity','.7').attr('result','color');
  glow.append('feComposite').attr('in','color').attr('in2','blur').attr('operator','in').attr('result','glow');
  const merge = glow.append('feMerge'); merge.append('feMergeNode').attr('in','glow'); merge.append('feMergeNode').attr('in','SourceGraphic');

  const tooltip = document.createElement('div');
  tooltip.className = 'map-tooltip';
  tooltip.setAttribute('role','status');
  tooltip.hidden = true;
  container.appendChild(tooltip);

  const mapData = window.PROFIIT_US_ATLAS
    ? Promise.resolve(window.PROFIIT_US_ATLAS)
    : fetch('assets/states-10m.json').then(r => {
        if (!r.ok) throw new Error('Map data unavailable');
        return r.json();
      });
  mapData.then(us => {
    const allStates = topojson.feature(us, us.objects.states).features;
    const states = allStates.filter(d => !['02','15','72'].includes(String(d.id).padStart(2,'0')));
    const collection = {type:'FeatureCollection',features:states};
    const projection = d3.geoAlbersUsa().fitExtent([[28,24],[width-46,height-32]], collection);
    const path = d3.geoPath(projection);
    const stateLayer = svg.append('g').attr('class','map-states');
    stateLayer.selectAll('path').data(states).join('path')
      .attr('class', d => highlightedStates.has(fipsToCode[String(d.id).padStart(2,'0')]) ? 'map-state is-highlighted' : 'map-state')
      .attr('data-state', d => fipsToCode[String(d.id).padStart(2,'0')] || '')
      .attr('d', path);

    const labelOverrides = {CA:[-7,4],CO:[-24,-2],GA:[0,0],IL:[-3,4],IN:[5,8],NV:[-4,0],NY:[-10,-7],OH:[2,6],PA:[4,-3],TX:[-18,12],WI:[-12,-7]};
    states.forEach(feature => {
      const code = fipsToCode[String(feature.id).padStart(2,'0')];
      if (!highlightedStates.has(code) || ['MA','NJ','MD','FL'].includes(code)) return;
      let [x,y] = path.centroid(feature); const shift = labelOverrides[code] || [0,0]; x += shift[0]; y += shift[1];
      svg.append('text').attr('class','state-initial').attr('x',x).attr('y',y).text(code);
    });

    const callouts = {
      MA:{anchor:[-71.8,42.25],label:[908,139]},
      NJ:{anchor:[-74.6,40.2],label:[928,248]},
      MD:{anchor:[-76.7,38.95],label:[922,315]},
      FL:{anchor:[-80.65,28.55],label:[848,501]}
    };
    Object.entries(callouts).forEach(([code,cfg]) => {
      const start = projection(cfg.anchor); if (!start) return;
      const [x,y] = cfg.label;
      svg.append('path').attr('class','state-leader').attr('d',`M${start[0]},${start[1]} L${x-12},${y-4}`);
      svg.append('text').attr('class','state-initial callout').attr('x',x).attr('y',y).text(code);
    });

    const showTip = (event,d,node) => {
      tooltip.textContent = `${d.name}, ${d.state}`; tooltip.hidden = false;
      const box = container.getBoundingClientRect(); const pin = node.getBoundingClientRect();
      tooltip.style.left = `${pin.left - box.left + pin.width/2}px`;
      tooltip.style.top = `${pin.top - box.top - 8}px`;
    };
    const hideTip = () => { tooltip.hidden = true; };
    const pins = svg.append('g').attr('class','map-pins').selectAll('g').data(cities).join('g')
      .attr('class','market-pin').attr('tabindex','0').attr('role','button')
      .attr('aria-label',d=>`${d.name}, ${d.state}`)
      .attr('transform',d=>{const p=projection([d.lon,d.lat]); return p?`translate(${p[0]},${p[1]})`:'translate(-100,-100)';});
    pins.append('circle').attr('class','pin-hit').attr('r',16);
    pins.append('path').attr('class','pin-shape').attr('d','M0,0 C-8,-9 -9,-15 -9,-20 A9,9 0 1,1 9,-20 C9,-15 8,-9 0,0 Z');
    pins.append('circle').attr('class','pin-center').attr('cy',-20).attr('r',3.4);
    pins.on('pointerenter',function(event,d){showTip(event,d,this);})
      .on('pointerleave',hideTip).on('focus',function(event,d){showTip(event,d,this);}).on('blur',hideTip)
      .on('click',function(event,d){event.stopPropagation(); showTip(event,d,this);});
    document.addEventListener('click',hideTip);
    document.addEventListener('keydown',event=>{if(event.key==='Escape')hideTip();});
  }).catch(error => {
    container.innerHTML = '<p class="map-loading">The project map could not load. Please refresh the page.</p>';
    console.error(error);
  });
})();
