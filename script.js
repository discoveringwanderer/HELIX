(function(){
  const plateScreen = document.getElementById('plateScreen');
  const parkingScreen = document.getElementById('parkingScreen');
  const parkingInfo = document.getElementById('parkingInfo');
  const parkedSlotIndicator = document.getElementById('parkedSlotIndicator');
  const leaveSlotBtn = document.getElementById('leaveSlotBtn');
  const savePlateBtn = document.getElementById('savePlateBtn');
  const vehicleNameInput = document.getElementById('vehicleNameInput');
  const licensePlateInput = document.getElementById('licensePlateInput');
  const backBtn = document.getElementById('backBtn');
  const screenTitle = document.getElementById('screenTitle');
  const vehicleInfo = document.getElementById('vehicleInfo');
  const vehicleNameDisplay = document.getElementById('vehicleNameDisplay');
  const vehiclePlateDisplay = document.getElementById('vehiclePlateDisplay');
  const toastMessage = document.getElementById('toastMessage');
  const homeBtn = document.getElementById('homeBtn');
  const backToHomeBtn = document.getElementById('backToHomeBtn');
  const backToHomeParkingBtn = document.getElementById('backToHomeParkingBtn');


  function showScreen(screen) {
    // Hide all screens
    welcome.classList.add('hidden');
    plateScreen.classList.add('hidden');
    parkingScreen.classList.add('hidden');
  
    // Show selected screen
    if(screen === 'welcome') welcome.classList.remove('hidden');
    else if(screen === 'plate') plateScreen.classList.remove('hidden');
    else if(screen === 'parking') { 
      parkingScreen.classList.remove('hidden'); 
      renderFloorPlan(); 
    }
  
    showParkingInfo();
    updateStepText(); // This will now correctly update the heading
  }

  function navigateBack() {
    // If we are on the parking screen, go to plate
    if (!parkingScreen.classList.contains('hidden')) {
      parkingScreen.classList.add('hidden');
      plateScreen.classList.remove('hidden');
    } 
    // Otherwise go back to welcome
    else if (!plateScreen.classList.contains('hidden')) {
      plateScreen.classList.add('hidden');
      welcome.classList.remove('hidden');
    }
    updateStepText(); // This updates the title automatically
  }

  backBtn.addEventListener('click', navigateBack);
  homeBtn.addEventListener('click', goHome);
  backToHomeBtn.addEventListener('click', goHome);
  backToHomeParkingBtn.addEventListener('click', goHome);

  function goHome(){
    slotDetail.setAttribute('aria-hidden','true');
    showScreen('welcome');
  }

  function updateStepText(){
    const heading = document.querySelector('.heading');
    const step = document.querySelector('.step');

    if(!welcome.classList.contains('hidden')){
      screenTitle.textContent = 'Welcome to Helix';
      if(heading) heading.textContent = 'Welcome to Helix';
      if(step) step.textContent = 'Step 1: Start here';
      backBtn.classList.add('hidden');
      homeBtn.classList.add('hidden');
      backToHomeBtn.classList.add('hidden');
      backToHomeParkingBtn.classList.add('hidden');
    } else if(!plateScreen.classList.contains('hidden')){
      screenTitle.textContent = 'Register your plate';
      if(heading) heading.textContent = 'Register your plate';
      if(step) step.textContent = 'Step 2: Enter vehicle details';
      backBtn.classList.remove('hidden');
      homeBtn.classList.remove('hidden');
      backToHomeBtn.classList.remove('hidden');
      backToHomeParkingBtn.classList.add('hidden');
    } else if(!parkingScreen.classList.contains('hidden')){
      screenTitle.textContent = 'Select floor & slot';
      if(heading) heading.textContent = 'Select floor & slot';
      if(step) step.textContent = 'Step 3: Choose available parking';
      backBtn.classList.remove('hidden');
      homeBtn.classList.remove('hidden');
      backToHomeBtn.classList.add('hidden');
      backToHomeParkingBtn.classList.remove('hidden');
    }
  }

  function showToast(message){
    if(!toastMessage) return;
    toastMessage.textContent = message;
    toastMessage.classList.remove('hidden');
    clearTimeout(showToast.timeout);
    showToast.timeout = setTimeout(()=>{
      toastMessage.classList.add('hidden');
    }, 4000);
  }

  // edit-mode removed

  // Welcome screen logic
  const welcome = document.getElementById('welcome');
  const findParking = document.getElementById('findParking');
  let createdVehicle = null;
  let reservedSlot = null;

  findParking.addEventListener('click', ()=>{
    showScreen('plate');
    vehicleNameInput.focus();
  });

  showScreen('welcome');

  savePlateBtn.addEventListener('click', ()=>{
    const name = vehicleNameInput.value.trim();
    const plate = licensePlateInput.value.trim().toUpperCase();
    if(!name){ alert('Please enter a vehicle name.'); vehicleNameInput.focus(); return; }
    if(!plate){ alert('Please enter a license plate.'); licensePlateInput.focus(); return; }
    if(!/^[A-Z0-9\s-]+$/.test(plate)){
      alert('License plate contains invalid characters. Use letters, numbers and spaces only.');
      licensePlateInput.focus();
      return;
    }

    createdVehicle = { name, plate };
    console.log('Vehicle created:', createdVehicle);
    showToast('Vehicle created: ' + name + ' — ' + plate);

    // Force navigation to parking screen and render UI components explicitly.
    try{
      plateScreen.classList.add('hidden');
      parkingScreen.classList.remove('hidden');
      console.log('Navigated to parking screen');
      // Re-render map UI to ensure everything shows correctly
      renderLegend();
      renderFloorTabs();
      renderFloorPlan();
      showParkingInfo();
      updateStepText();
    } catch(err){
      console.error('Failed to show parking screen:', err);
      // fallback to original flow
      showScreen('parking');
      try{ updateFlowState(); } catch(e){ console.warn('updateFlowState error', e); }
    }
  });

  // --- Floor & slot map logic ---
  const floorTabs = document.getElementById('floorTabs');
  const floorPlan = document.getElementById('floorPlan');
  const floorLegend = document.getElementById('floorLegend');
  const slotDetail = document.getElementById('slotDetail');
  const slotTitle = document.getElementById('slotTitle');
  const slotFeatures = document.getElementById('slotFeatures');
  const slotStatus = document.getElementById('slotStatus');
  const toggleSlotBtn = document.getElementById('toggleSlotBtn');
  const closeSlotDetail = document.getElementById('closeSlotDetail');
  let activeSlot = null;

  // sample floor data
  const slotLayout = [
    // top row (cols 2-11)
    {col:2,row:1,status:'occupied',sepRight:true},
    {col:3,row:1,status:'priority',sepRight:true},
    {col:4,row:1,status:'available',sepRight:true},
    {col:5,row:1,status:'available',sepRight:true},
    {col:6,row:1,status:'available',sepRight:true},
    {col:7,row:1,status:'available',sepRight:true},
    {col:8,row:1,status:'available',sepRight:true},
    {col:9,row:1,status:'available',sepRight:true},
    {col:10,row:1,status:'available',sepRight:true},
    {col:11,row:1,status:'electric',features:['Accessible charging'],sepRight:false},

    // middle rows with gap (no col5) and elevator area at center-right
    {col:2,row:2,status:'priority',sepRight:true},
    {col:3,row:2,status:'available',sepRight:true},
    {col:4,row:2,status:'available',sepRight:false},
    {col:6,row:2,status:'available',sepRight:true},
    {col:7,row:2,status:'available',sepRight:true},
    {col:8,row:2,status:'available',sepRight:true},
    {col:9,row:2,status:'occupied',sepRight:true},
    {col:10,row:2,status:'available',sepRight:true},
    {col:11,row:2,status:'available',sepRight:false},

    {col:2,row:3,status:'electric',features:['Accessible charging'],sepRight:true},
    {col:3,row:3,status:'available',sepRight:true},
    {col:4,row:3,status:'available',sepRight:false},
    {col:6,row:3,status:'available',sepRight:true},
    {col:7,row:3,status:'available',sepRight:true},
    {col:8,row:3,status:'available',sepRight:true},
    {col:9,row:3,status:'available',sepRight:true},
    {col:10,row:3,status:'occupied',sepRight:true},
    {col:11,row:3,status:'available',sepRight:false},

    // right column vertical (col 12)
    {col:12,row:2,status:'available'},
    {col:12,row:3,status:'available'},
    {col:12,row:4,status:'available'},
    {col:12,row:5,status:'electric',features:['Accessible charging']},

    {col:2,row:4,status:'available'},{col:3,row:4,status:'available'}
  ];

  const floors = [
    { id: 'B', name: 'Basement', slots: [] },
    { id: '1', name: 'Level 1', slots: [] },
    { id: '2', name: 'Level 2', slots: [] }
  ];

  function seedSlots(){
    floors.forEach((f)=>{
      f.slots = [];
      slotLayout.forEach((pos,i)=>{
        const id = `P_${f.id}_${String(i+1).padStart(2,'0')}`;
        // respect explicit layout status/features when provided, otherwise randomize
        let status = pos.status || 'available';
        let features = pos.features ? [...pos.features] : [];
        if(!pos.status){
          const r = Math.random();
          if(r>0.85) { status='occupied'; }
          else if(r>0.7) { status='priority'; }
          else if(r>0.55) { status='electric'; features.push('Accessible charging'); }
        }
        f.slots.push({
          ...pos,
          id,
          label: `${i+1}`,
          status,
          baseStatus: pos.status || status,
          features,
          reservedByUser: false,
          floorName: f.name
        });
      });
    });
  }

  function renderLegend(){
    floorLegend.innerHTML = '';
    const items = [
      ['available','#d4d4d4','Available'],
      ['occupied','#b33b3b','Not available'],
      ['priority','#d18b25','Priority'],
      ['electric','#d0c969','Accessible charging'],
      ['reserved','#4d6dff','Reserved by you']
    ];
    items.forEach(it=>{
      const row = document.createElement('div'); row.className='item';
      const sw = document.createElement('div'); sw.className='swatch'; sw.style.background=it[1];
      row.appendChild(sw);
      const text = document.createElement('div'); text.textContent = it[2]; row.appendChild(text);
      floorLegend.appendChild(row);
    });
  }

  let currentFloor = 0;

  function renderFloorTabs(){
    floorTabs.innerHTML='';
    floors.forEach((f,idx)=>{
      const btn = document.createElement('button'); btn.className='floor-tab'; btn.textContent=f.name; btn.dataset.index=idx;
      if(idx===currentFloor) btn.classList.add('active');
      btn.addEventListener('click', ()=>{
        if(!createdVehicle){ alert('Please register your plate first.'); return; }
        currentFloor = idx; renderFloorTabs(); renderFloorPlan();
      });
      floorTabs.appendChild(btn);
    });
  }

  function renderFloorPlan(){
    floorPlan.innerHTML='';
    const f = floors[currentFloor];
    f.slots.forEach((s,si)=>{
      const el = document.createElement('button');
      el.className='slot';
      el.type='button';
      el.dataset.idx = si;
      el.style.gridColumn = `${s.col}`;
      el.style.gridRow = `${s.row}`;
      el.textContent = 'P';
      if(s.sepLeft){ el.classList.add('sep-left'); const lsep = document.createElement('span'); lsep.className='sep'; el.appendChild(lsep); }
      if(s.sepRight){ const rsep = document.createElement('span'); rsep.className='sep'; el.appendChild(rsep); }

      const status = s.reservedByUser ? 'occupied' : s.status;
      el.classList.add(status);
      if(status==='occupied' && !s.reservedByUser) el.classList.add('disabled');

        if(s.features.length){
        const badge = document.createElement('span');
        badge.className = 'slot-badge';
        badge.textContent = s.features.includes('Accessible charging') ? '⚡' : '★';
        el.appendChild(badge);
      } else if(status==='priority'){
        const badge = document.createElement('span');
        badge.className = 'slot-badge';
        badge.textContent = '★';
        el.appendChild(badge);
      }

      if(s.reservedByUser){
        el.classList.add('reserved');
        const reservedBadge = document.createElement('span');
        reservedBadge.className = 'slot-badge reserved-label';
        reservedBadge.textContent = 'You';
        el.appendChild(reservedBadge);
      }

      el.addEventListener('click', ()=>{
        if(!createdVehicle){ alert('Please register your plate first.'); return; }
        if(status==='occupied' && !s.reservedByUser){
          alert('This parking slot is not available. Please choose another slot.');
          return;
        }
        showSlotDetail(s);
      });
      floorPlan.appendChild(el);
    });
  }

  function toggleSlotReservation(slot){
    if(slot.reservedByUser){
      slot.reservedByUser = false;
      slot.status = slot.baseStatus;
      showToast(`${slot.id} is now available again.`);
      reservedSlot = null;
      renderFloorPlan();
      showParkingInfo();
      closeSlot();
      goHome();
      return;
    }

    if(reservedSlot && reservedSlot !== slot){
      alert('You already have a reserved slot. Leave it before reserving another.');
      return;
    }
    slot.reservedByUser = true;
    slot.status = 'occupied';
    reservedSlot = slot;
    alert(`${slot.id} is now reserved for you.`);
    renderFloorPlan();
    showSlotDetail(slot);
    showParkingInfo();
  }

  function showSlotDetail(slot){
    activeSlot = slot;
    slotTitle.textContent = slot.id + ' — ' + slot.label;
    slotFeatures.textContent = slot.features.length? slot.features.join(', ') : 'No special features';
    let statusText = slot.reservedByUser ? 'Reserved by you' : (slot.status.charAt(0).toUpperCase() + slot.status.slice(1));
    slotStatus.textContent = statusText;
    if(reservedSlot && reservedSlot !== slot){
      toggleSlotBtn.textContent = 'Leave current slot first';
      toggleSlotBtn.disabled = true;
    } else {
      toggleSlotBtn.textContent = slot.reservedByUser ? 'Leave slot' : 'Reserve slot';
      toggleSlotBtn.disabled = slot.status==='occupied' && !slot.reservedByUser;
    }
    slotDetail.setAttribute('aria-hidden','false');
  }
  function closeSlot(){ slotDetail.setAttribute('aria-hidden','true'); }
  closeSlotDetail.addEventListener('click', closeSlot);
  toggleSlotBtn.addEventListener('click', ()=>{
    if(!activeSlot) return;
    toggleSlotReservation(activeSlot);
  });

  // show/hide floorSection depending on flow state
  function showParkingInfo(){
    if(createdVehicle){
      vehicleInfo.classList.remove('hidden');
      vehicleNameDisplay.textContent = createdVehicle.name;
      vehiclePlateDisplay.textContent = createdVehicle.plate;
    } else {
      vehicleInfo.classList.add('hidden');
    }
    
    if(createdVehicle){
      parkingInfo.classList.remove('hidden');
      
      if(reservedSlot){
        parkedSlotIndicator.textContent = `${reservedSlot.id} on ${reservedSlot.floorName}`;
        leaveSlotBtn.classList.remove('hidden');
      } else {
        parkedSlotIndicator.textContent = 'No slot reserved yet';
        leaveSlotBtn.classList.add('hidden');
      }
    } else {
      parkingInfo.classList.add('hidden');
      leaveSlotBtn.classList.add('hidden');
    }
  }

  leaveSlotBtn.addEventListener('click', ()=>{
    if(reservedSlot){
      reservedSlot.reservedByUser = false;
      reservedSlot.status = reservedSlot.baseStatus;
      showToast(`${reservedSlot.id} has been released.`);
      reservedSlot = null;
      renderFloorPlan();
      showParkingInfo();
      closeSlot();
      goHome();
    }
  });

  function updateFlowState(){
    plateScreen.classList.add('hidden');
    parkingScreen.classList.add('hidden');
    if(createdVehicle){
      parkingScreen.classList.remove('hidden');
    }
    showParkingInfo();
  }

  // initialize
  seedSlots(); renderLegend(); renderFloorTabs(); renderFloorPlan(); updateFlowState();
})();