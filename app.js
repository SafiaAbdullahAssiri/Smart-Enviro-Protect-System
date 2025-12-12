const VIOLATIONS = [
  {
    type: "صيد جائر",
    location: "المحمية الشمالية",
    city: "حائل",
    top: "25%",
    left: "43%",
    risk: "مرتفع"
  },
  {
    type: "رعي مخالف",
    location: "المحمية الصحراوية",
    city: "الرياض",
    top: "50%",
    left: "50%",
    risk: "متوسط"
  },
  {
    type: "صيد جائر",
    location: "المحمية الساحلية الغربية",
    city: "جدة",
    top: "48%",
    left: "18%",
    risk: "مرتفع"
  },
  {
    type: "احتطاب غير نظامي",
    location: "المحمية الجبلية",
    city: "مكة المكرمة",
    top: "52%",
    left: "20%",
    risk: "متوسط"
  },
  {
    type: "رعي مخالف",
    location: "منطقة الحرم",
    city: "المدينة المنورة",
    top: "42%",
    left: "22%",
    risk: "متوسط"
  },
  {
    type: "صيد جائر",
    location: "المحمية الشرقية",
    city: "الدمام",
    top: "45%",
    left: "72%",
    risk: "مرتفع"
  },
  {
    type: "رعي مخالف",
    location: "المحمية الساحلية الشرقية",
    city: "الخبر",
    top: "46%",
    left: "74%",
    risk: "منخفض"
  },
  {
    type: "احتطاب غير نظامي",
    location: "المحمية الجبلية الغربية",
    city: "الطائف",
    top: "54%",
    left: "24%",
    risk: "متوسط"
  },
  {
    type: "رعي مخالف",
    location: "محمية القصيم",
    city: "بريدة",
    top: "40%",
    left: "35%",
    risk: "منخفض"
  },
  {
    type: "صيد جائر",
    location: "المحمية الشمالية الغربية",
    city: "تبوك",
    top: "22%",
    left: "28%",
    risk: "مرتفع"
  },
  {
    type: "قطع أشجار",
    location: "المحمية الجنوبية الغربية",
    city: "أبها",
    top: "70%",
    left: "30%",
    risk: "مرتفع"
  },
  {
    type: "صيد جائر",
    location: "المحمية الساحلية الجنوبية",
    city: "جازان",
    top: "72%",
    left: "28%",
    risk: "متوسط"
  },
  {
    type: "رعي مخالف",
    location: "محمية نجران",
    city: "نجران",
    top: "68%",
    left: "38%",
    risk: "متوسط"
  }
];

const autoDetectStatus = document.getElementById("autoDetectStatus");
const autoDetectDot = document.getElementById("autoDetectDot");
const lastDetectionTime = document.getElementById("lastDetectionTime");
const nextDetectionCountdown = document.getElementById("nextDetectionCountdown");

let autoDetectionTimer = null;
let nextDetectionTime = 0;
const mapContainer = document.getElementById("mapContainer");
const list = document.getElementById("violationsList");

// Dashboard elements
const totalViolationsEl = document.getElementById("totalViolations");
const citiesCountEl = document.getElementById("citiesCount");
const violationTypesEl = document.getElementById("violationTypes");
const citiesListEl = document.getElementById("citiesList");

// Dashboard statistics - Initialize with all possible cities and violation types
let dashboardStats = {
  total: 0,
  cities: new Map(), // Store city name -> count
  types: {} // Store violation type -> count
};

// Initialize dashboard with all cities and types from VIOLATIONS array
function initializeDashboard() {
  const allCities = new Set();
  const allTypes = new Set();
  
  VIOLATIONS.forEach(v => {
    if (v.city) allCities.add(v.city);
    if (v.type) allTypes.add(v.type);
  });
  
  // Initialize cities with 0 count
  allCities.forEach(city => {
    dashboardStats.cities.set(city, 0);
  });
  
  // Initialize types with 0 count
  allTypes.forEach(type => {
    dashboardStats.types[type] = 0;
  });
}

function updateDashboard() {
  // Update total violations
  totalViolationsEl.textContent = dashboardStats.total;
  
  // Update cities count (only cities with violations > 0)
  const activeCitiesCount = Array.from(dashboardStats.cities.values()).filter(count => count > 0).length;
  citiesCountEl.textContent = activeCitiesCount;
  
  // Update violation types - show all types, sorted by count
  const typesArray = Object.entries(dashboardStats.types).sort((a, b) => b[1] - a[1]);
  violationTypesEl.innerHTML = typesArray.map(([type, count]) => {
    const isActive = count > 0;
    return `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; border-bottom: 1px solid #f5f5f5; opacity: ${isActive ? '1' : '0.4'};">
        <span style="font-size: 13px; color: #424242; font-weight: 500;">${type}</span>
        <span style="background: ${isActive ? 'linear-gradient(135deg, #d32f2f 0%, #c62828 100%)' : '#e0e0e0'}; color: ${isActive ? 'white' : '#9e9e9e'}; padding: 4px 12px; border-radius: 4px; font-size: 11px; font-weight: 700; min-width: 35px; text-align: center;">${count}</span>
      </div>
    `;
  }).join('');
  
  // Update cities list - show all cities with their counts in a grid
  const citiesArray = Array.from(dashboardStats.cities.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  citiesListEl.innerHTML = citiesArray.map(([city, count]) => {
    const isActive = count > 0;
    return `
      <div style="
        background: ${isActive ? 'linear-gradient(135deg, #1976d2 0%, #1565c0 100%)' : 'linear-gradient(135deg, #f5f5f5 0%, #eeeeee 100%)'};
        padding: 12px;
        border-radius: 6px;
        border: 1px solid ${isActive ? '#1565c0' : '#e0e0e0'};
        display: flex;
        flex-direction: column;
        gap: 6px;
        transition: all 0.3s ease;
        box-shadow: ${isActive ? '0 2px 8px rgba(25, 118, 210, 0.2)' : '0 1px 3px rgba(0,0,0,0.05)'};
      ">
        <div style="
          font-size: 12px;
          color: ${isActive ? '#ffffff' : '#757575'};
          font-weight: 600;
          letter-spacing: 0.3px;
        ">${city}</div>
        <div style="
          display: flex;
          justify-content: space-between;
          align-items: center;
        ">
          <span style="
            font-size: 10px;
            color: ${isActive ? 'rgba(255,255,255,0.8)' : '#9e9e9e'};
            text-transform: uppercase;
            letter-spacing: 0.5px;
          ">المخالفات</span>
          <span style="
            background: ${isActive ? 'rgba(255,255,255,0.25)' : '#bdbdbd'};
            color: ${isActive ? '#ffffff' : '#757575'};
            padding: 4px 10px;
            border-radius: 12px;
            font-size: 13px;
            font-weight: 700;
            min-width: 30px;
            text-align: center;
            box-shadow: ${isActive ? 'inset 0 1px 3px rgba(0,0,0,0.2)' : 'none'};
          ">${count}</span>
        </div>
      </div>
    `;
  }).join('');
}

// Initialize Leaflet map
let leafletMap = null;
let leafletMarkersLayer = null;

function initializeMap() {
  // Create map centered on Saudi Arabia with more zoom out
  leafletMap = L.map('mapContainer', {
    zoomControl: false,        // Remove +/- zoom buttons
    scrollWheelZoom: false,    // Disable mouse wheel zoom
    doubleClickZoom: false,    // Disable double-click zoom
    touchZoom: false,          // Disable touch pinch zoom
    boxZoom: false,            // Disable shift+drag zoom
    dragging: false,           // Disable map panning
    attributionControl: true   // Keep attribution
  }).setView([24.774265, 46.738586], 5);

  // Add Satellite imagery tiles (Esri World Imagery)
  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles © Esri',
    maxZoom: 19
  }).addTo(leafletMap);

  // Create layer group for markers
  leafletMarkersLayer = L.layerGroup().addTo(leafletMap);
}
const emptyState = document.getElementById("emptyState");

const detailsContainer = document.getElementById("violationDetails");
const noViolationMsg = document.getElementById("noViolationMsg");
const vTypeEl = document.getElementById("vType");
const vLocationEl = document.getElementById("vLocation");
const vTimeEl = document.getElementById("vTime");
const vRiskEl = document.getElementById("vRisk");

let detectedViolations = [];
let violationMarkers = [];

const tabBtns = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");
const leftPanel = document.querySelector(".left-panel");

tabBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const targetTab = btn.getAttribute("data-tab");
    
    tabBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    
    tabContents.forEach(content => {
      content.classList.remove("active");
    });
    
    document.getElementById(targetTab + "Tab").classList.add("active");
    
    // Hide left panel (dashboard) and violation details when on test tab
    const rightPanel = document.querySelector(".right-panel");
    const violationDetailsCard = document.getElementById("violationDetailsCard");
    
    if (targetTab === "test") {
      if (leftPanel) {
        leftPanel.style.setProperty("display", "none", "important");
      }
      if (rightPanel) {
        rightPanel.style.setProperty("width", "100%", "important");
      }
      if (violationDetailsCard) {
        violationDetailsCard.style.setProperty("display", "none", "important");
      }
    } else {
      if (leftPanel) {
        leftPanel.style.setProperty("display", "flex", "important");
      }
      if (rightPanel) {
        rightPanel.style.setProperty("width", "62%", "important");
      }
      if (violationDetailsCard) {
        violationDetailsCard.style.setProperty("display", "block", "important");
      }
    }
  });
});

let cameraRefreshInterval;

function startCameraFeeds() {
  if (cameraRefreshInterval) return;
  
  cameraRefreshInterval = setInterval(() => {
    updateCameraImages();
  }, 2000);
  
  updateCameraImages();
}

function updateCameraImages() {
  const timestamp = Date.now();
  
  for (let i = 1; i <= 3; i++) {
    const img = document.getElementById(`camera${i}`);
    img.src = `detections/camera_${i}_latest.jpg?t=${timestamp}`;
    
    img.onerror = () => {
      img.src = "";
      img.alt = "لا توجد بيانات من الكاميرا";
    };
  }
}

let videoStream = null;
let isDetecting = false;
let detectionInterval = null;

const startVideoBtn = document.getElementById("startVideoBtn");
const stopVideoBtn = document.getElementById("stopVideoBtn");
const videoFeed = document.getElementById("videoFeed");
const detectionCanvas = document.getElementById("detectionCanvas");
const noVideoMsg = document.getElementById("noVideoMsg");
const statusText = document.getElementById("statusText");
const canvasCtx = detectionCanvas ? detectionCanvas.getContext("2d") : null;

startVideoBtn.addEventListener("click", async () => {
  try {
    videoStream = await navigator.mediaDevices.getUserMedia({ 
      video: { width: 1280, height: 720 } 
    });
    
    videoFeed.srcObject = videoStream;
    videoFeed.play();
    noVideoMsg.style.display = "none";
    
    videoFeed.onloadedmetadata = () => {
      // Set canvas to match video dimensions
      detectionCanvas.width = videoFeed.videoWidth;
      detectionCanvas.height = videoFeed.videoHeight;
      videoFeed.style.display = "block";
      detectionCanvas.style.display = "block";
      
      console.log(`Video loaded: ${videoFeed.videoWidth}x${videoFeed.videoHeight}`);
      console.log('Starting detection...');
      
      startVideoBtn.style.display = "none";
      stopVideoBtn.style.display = "inline-block";
      statusText.textContent = "نشط - جارٍ الكشف";
      statusText.previousElementSibling.style.background = "#0f9b0f";
      
      isDetecting = true;
      currentDetections = [];
      
      console.log('Canvas context:', canvasCtx);
      console.log('Video element:', videoFeed);
      console.log('Canvas size:', detectionCanvas.width, 'x', detectionCanvas.height);
      
      drawFrame();
      detectVideoFrame();
    };
  } catch (error) {
    alert("تعذر الوصول إلى الكاميرا: " + error.message);
  }
});

stopVideoBtn.addEventListener("click", () => {
  stopVideoDetection();
});

function stopVideoDetection() {
  isDetecting = false;
  currentDetections = [];
  
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  
  if (videoStream) {
    videoStream.getTracks().forEach(track => track.stop());
    videoStream = null;
  }
  
  if (detectionInterval) {
    clearInterval(detectionInterval);
    detectionInterval = null;
  }
  
  videoFeed.style.display = "none";
  noVideoMsg.style.display = "block";
  detectionCanvas.style.display = "none";
  if (canvasCtx) {
    canvasCtx.clearRect(0, 0, detectionCanvas.width, detectionCanvas.height);
  }
  
  startVideoBtn.style.display = "inline-block";
  stopVideoBtn.style.display = "none";
  statusText.textContent = "غير نشط";
  statusText.previousElementSibling.style.background = "#999";
}

let currentDetections = [];
let animationFrameId = null;

function drawFrame() {
  if (!isDetecting || !canvasCtx || !videoFeed.videoWidth) {
    if (isDetecting) {
      animationFrameId = requestAnimationFrame(drawFrame);
    }
    return;
  }
  
  // Draw video frame first
  try {
    canvasCtx.drawImage(videoFeed, 0, 0, detectionCanvas.width, detectionCanvas.height);
  } catch (e) {
    console.error('Draw error:', e);
    animationFrameId = requestAnimationFrame(drawFrame);
    return;
  }
  
  // Draw detection boxes on top
  if (currentDetections.length > 0) {
    currentDetections.forEach((det, i) => {
      if (det.box) {
        const [x1, y1, x2, y2] = det.box;
        
        const width = x2 - x1;
        const height = y2 - y1;
        
        // Draw bright green box with thick lines
        canvasCtx.strokeStyle = '#00ff00';
        canvasCtx.lineWidth = 4;
        canvasCtx.strokeRect(x1, y1, width, height);
        
        // Draw semi-transparent background for label
        const label = `${det.class_name} ${(det.confidence * 100).toFixed(0)}%`;
        canvasCtx.font = 'bold 16px Arial';
        const textWidth = canvasCtx.measureText(label).width;
        
        canvasCtx.fillStyle = 'rgba(0, 255, 0, 0.8)';
        canvasCtx.fillRect(x1, y1 - 25, textWidth + 10, 25);
        
        // Draw label text
        canvasCtx.fillStyle = '#000';
        canvasCtx.fillText(label, x1 + 5, y1 - 7);
        
        console.log(`Drew box ${i}: ${label} at [${x1.toFixed(0)}, ${y1.toFixed(0)}] size: ${width.toFixed(0)}x${height.toFixed(0)}`);
      }
    });
  }
  
  // Continue drawing next frame
  animationFrameId = requestAnimationFrame(drawFrame);
}

async function detectVideoFrame() {
  if (!isDetecting || !canvasCtx) return;
  
  try {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = detectionCanvas.width;
    tempCanvas.height = detectionCanvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(videoFeed, 0, 0, tempCanvas.width, tempCanvas.height);
    
    const blob = await new Promise(resolve => tempCanvas.toBlob(resolve, 'image/jpeg', 0.8));
    
    const formData = new FormData();
    formData.append("image", blob);
    
    const response = await fetch("http://localhost:5000/detect", {
      method: "POST",
      body: formData
    });
    
    const result = await response.json();
    
    console.log('Server response:', result);
    
    if (result.success && result.detections) {
      // Scale coordinates from original image size to canvas size
      const scaleX = detectionCanvas.width / (result.original_width || detectionCanvas.width);
      const scaleY = detectionCanvas.height / (result.original_height || detectionCanvas.height);
      
      currentDetections = result.detections.filter(det => det.box).map(det => ({
        ...det,
        box: [
          det.box[0] * scaleX,
          det.box[1] * scaleY,
          det.box[2] * scaleX,
          det.box[3] * scaleY
        ]
      }));
      
      console.log("Updated detections:", currentDetections.length, `Scale: ${scaleX.toFixed(2)}x${scaleY.toFixed(2)}`);
      if (currentDetections.length > 0) {
        console.log('First detection:', currentDetections[0]);
      }
      
      // Force redraw with new detections
      if (isDetecting && canvasCtx) {
        canvasCtx.clearRect(0, 0, detectionCanvas.width, detectionCanvas.height);
        canvasCtx.drawImage(videoFeed, 0, 0, detectionCanvas.width, detectionCanvas.height);
      }
    }
  } catch (error) {
    console.error("Detection error:", error);
  }
  
  if (isDetecting) {
    setTimeout(detectVideoFrame, 500);
  }
}

// Auto detection function
function detectViolation() {
  const randomIndex = Math.floor(Math.random() * VIOLATIONS.length);
  const v = VIOLATIONS[randomIndex];

  const timeNow = new Date().toLocaleString("ar-SA", {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const violationRecord = {
    ...v,
    time: new Date().toLocaleString("ar-SA"),
    id: Date.now()
  };

  detectedViolations.push(violationRecord);

  // Update dashboard statistics
  dashboardStats.total++;
  
  // Update city count - increment the specific city
  if (violationRecord.city && dashboardStats.cities.has(violationRecord.city)) {
    dashboardStats.cities.set(violationRecord.city, dashboardStats.cities.get(violationRecord.city) + 1);
  }
  
  // Update violation type count
  if (violationRecord.type && dashboardStats.types.hasOwnProperty(violationRecord.type)) {
    dashboardStats.types[violationRecord.type]++;
  }
  
  updateDashboard();

  // Create new marker for this violation
  createMarker(violationRecord);

  showViolationDetails(violationRecord);
  addViolationToList(violationRecord);
  
  // Update last detection time
  if (lastDetectionTime) {
    lastDetectionTime.textContent = timeNow;
  }
}

// Update countdown display
function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((nextDetectionTime - Date.now()) / 1000));
  if (nextDetectionCountdown) {
    if (remaining > 0) {
      nextDetectionCountdown.textContent = `${remaining}s`;
    } else {
      nextDetectionCountdown.textContent = "جارٍ...";
    }
  }
}

// Schedule next auto detection
function scheduleNextDetection() {
  // Random interval between 15-30 seconds
  const interval = (15 + Math.random() * 15) * 1000;
  nextDetectionTime = Date.now() + interval;
  
  // Update countdown every second
  const countdownInterval = setInterval(updateCountdown, 1000);
  updateCountdown();
  
  autoDetectionTimer = setTimeout(() => {
    clearInterval(countdownInterval);
    detectViolation();
    scheduleNextDetection();
  }, interval);
}

document.addEventListener("DOMContentLoaded", () => {
  initializeMap();
  startCameraFeeds();
  initializeDashboard(); // Initialize with all cities and types
  updateDashboard(); // Display the initialized dashboard
  // Start auto detection after 3 seconds
  setTimeout(() => {
    if (lastDetectionTime) {
      lastDetectionTime.textContent = "بدء الرصد...";
    }
    scheduleNextDetection();
  }, 3000);
});

function createMarker(v) {
  if (!leafletMap || !leafletMarkersLayer) return;
  
  // Convert percentage positions to approximate lat/lng coordinates
  // Saudi Arabia bounds: lat ~17-32, lng ~34-56
  const topPercent = parseFloat(v.top) / 100;
  const leftPercent = parseFloat(v.left) / 100;
  
  const lat = 32 - (topPercent * 15);  // 32 to 17
  const lng = 34 + (leftPercent * 22);  // 34 to 56
  
  // Create custom red marker icon
  const redIcon = L.divIcon({
    className: 'leaflet-marker-custom',
    html: '<div class="marker-dot"></div>',
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  });
  
  // Create marker
  const marker = L.marker([lat, lng], { icon: redIcon })
    .addTo(leafletMarkersLayer);
  
  // Add popup
  marker.bindPopup(`
    <div style="direction: rtl; text-align: right;">
      <strong style="color: #d32f2f; font-size: 15px;">${v.type}</strong><br>
      <span style="color: #666; font-size: 13px;">📍 ${v.location}</span><br>
      <span style="color: #999; font-size: 12px;"> ${v.time}</span>
    </div>
  `);
  
  // Add click event
  marker.on('click', () => {
    showViolationDetails(v);
    highlightListItem(v.id);
  });
  
  violationMarkers.push({ element: marker, data: v, lat, lng });
}

function highlightMarker(selectedMarker) {
  // Close all popups first
  if (leafletMap) {
    leafletMap.closePopup();
  }
  // Open popup for selected marker (Leaflet handles this automatically)
}

function highlightListItem(violationId) {
  // Remove highlight from all list items
  document.querySelectorAll('.violations-list li').forEach(li => {
    li.classList.remove('selected');
  });
  // Highlight selected list item
  const listItem = document.querySelector(`[data-violation-id="${violationId}"]`);
  if (listItem) {
    listItem.classList.add('selected');
    listItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function showViolationDetails(v) {
  noViolationMsg.classList.add("hidden");
  detailsContainer.classList.remove("hidden");

  vTypeEl.textContent = v.type;
  vLocationEl.textContent = v.location;
  vTimeEl.textContent = v.time;
  vRiskEl.textContent = v.risk;
}

function addViolationToList(v) {
  // Hide empty state when first violation is added
  if (emptyState) {
    emptyState.style.display = "none";
  }
  
  const li = document.createElement("li");
  li.setAttribute("data-violation-id", v.id);

  li.innerHTML = `
    <span class="type">${v.type}</span><br/>
    <span class="loc">${v.location}</span><br/>
    <span class="time">${v.time}</span>
  `;

  li.addEventListener("click", () => {
    // Find and open popup for corresponding marker
    const markerObj = violationMarkers.find(m => m.data.id === v.id);
    if (markerObj && leafletMap) {
      leafletMap.setView([markerObj.lat, markerObj.lng], 8, { animate: true });
      markerObj.element.openPopup();
    }
    showViolationDetails(v);
    highlightListItem(v.id);
  });

  list.prepend(li);
}

// ==================== Audio Detection ====================
const startAudioBtn = document.getElementById("startAudioBtn");
const stopAudioBtn = document.getElementById("stopAudioBtn");
const audioCanvas = document.getElementById("audioCanvas");
const audioStatusText = document.getElementById("audioStatusText");
const noAudioMsg = document.getElementById("noAudioMsg");
const audioDetectionResults = document.getElementById("audioDetectionResults");
const audioDetectionList = document.getElementById("audioDetectionList");

let audioContext = null;
let audioAnalyser = null;
let audioDataArray = null;
let audioStream = null;
let audioAnimationId = null;
let isAudioDetecting = false;
let audioDetectionInterval = null;
let mediaRecorder = null;
let audioChunks = [];

const audioCtx = audioCanvas ? audioCanvas.getContext("2d") : null;
const AUDIO_API_URL = 'http://localhost:5001/detect_audio';

startAudioBtn.addEventListener("click", async () => {
  try {
    audioStream = await navigator.mediaDevices.getUserMedia({ 
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      } 
    });
    
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    audioAnalyser = audioContext.createAnalyser();
    const source = audioContext.createMediaStreamSource(audioStream);
    
    source.connect(audioAnalyser);
    audioAnalyser.fftSize = 4096; // Increased for better frequency resolution
    audioAnalyser.smoothingTimeConstant = 0.3; // Reduced for faster response
    audioAnalyser.minDecibels = -90;
    audioAnalyser.maxDecibels = -10;
    
    const bufferLength = audioAnalyser.frequencyBinCount;
    audioDataArray = new Uint8Array(bufferLength);
    
    noAudioMsg.style.display = "none";
    audioDetectionResults.style.display = "block";
    
    startAudioBtn.style.display = "none";
    stopAudioBtn.style.display = "inline-block";
    audioStatusText.textContent = "نشط - جارٍ التحليل";
    audioStatusText.previousElementSibling.style.background = "#4caf50";
    audioStatusText.previousElementSibling.style.animation = "pulse 2s infinite";
    
    isAudioDetecting = true;
    
    console.log('Audio detection started successfully!');
    console.log('Audio context:', audioContext);
    console.log('Analyser:', audioAnalyser);
    console.log('Detection list element:', audioDetectionList);
    console.log('YAMNet Server URL:', AUDIO_API_URL);
    
    // Check if server is available
    fetch(AUDIO_API_URL.replace('/detect_audio', '/health'))
      .then(res => res.json())
      .then(data => {
        console.log('✅ YAMNet server is online:', data);
        if (audioDetectionList) {
          audioDetectionList.innerHTML = '<div style="color: #4caf50; padding: 12px; text-align: center; background: #e8f5e9; border-radius: 6px;">✅ متصل بخادم YAMNet - جاري التحليل...</div>';
        }
      })
      .catch(err => {
        console.warn('⚠️ YAMNet server not available, using local analysis:', err);
        if (audioDetectionList) {
          audioDetectionList.innerHTML = '<div style="color: #ff9800; padding: 12px; text-align: center; background: #fff3e0; border-radius: 6px;">⚠️ استخدام التحليل المحلي...</div>';
        }
      });
    
    // Show initial message
    if (audioDetectionList) {
      audioDetectionList.innerHTML = '<div style="color: #2196f3; padding: 12px; text-align: center; background: #e3f2fd; border-radius: 6px;"> بدء التحليل الصوتي...</div>';
    }
    
    drawAudioVisualization();
    startAudioDetection();
    
  } catch (error) {
    console.error("خطأ في الوصول للميكروفون:", error);
    alert("لا يمكن الوصول للميكروفون. يرجى التأكد من الأذونات.");
  }
});

stopAudioBtn.addEventListener("click", () => {
  isAudioDetecting = false;
  
  if (audioAnimationId) {
    cancelAnimationFrame(audioAnimationId);
    audioAnimationId = null;
  }
  
  if (audioDetectionInterval) {
    clearInterval(audioDetectionInterval);
    audioDetectionInterval = null;
  }
  
  if (audioStream) {
    audioStream.getTracks().forEach(track => track.stop());
    audioStream = null;
  }
  
  if (audioContext) {
    audioContext.close();
    audioContext = null;
  }
  
  noAudioMsg.style.display = "block";
  audioDetectionResults.style.display = "none";
  
  if (audioCtx) {
    audioCtx.clearRect(0, 0, audioCanvas.width, audioCanvas.height);
  }
  
  startAudioBtn.style.display = "inline-block";
  stopAudioBtn.style.display = "none";
  audioStatusText.textContent = "غير نشط";
  audioStatusText.previousElementSibling.style.background = "#999";
  audioStatusText.previousElementSibling.style.animation = "none";
});

function drawAudioVisualization() {
  if (!isAudioDetecting || !audioAnalyser || !audioCtx) return;
  
  audioAnimationId = requestAnimationFrame(drawAudioVisualization);
  
  audioAnalyser.getByteTimeDomainData(audioDataArray);
  
  audioCtx.fillStyle = "#fff";
  audioCtx.fillRect(0, 0, audioCanvas.width, audioCanvas.height);
  
  audioCtx.lineWidth = 2;
  audioCtx.strokeStyle = "#2196f3";
  audioCtx.beginPath();
  
  const sliceWidth = audioCanvas.width / audioDataArray.length;
  let x = 0;
  
  for (let i = 0; i < audioDataArray.length; i++) {
    const v = audioDataArray[i] / 128.0;
    const y = (v * audioCanvas.height) / 2;
    
    if (i === 0) {
      audioCtx.moveTo(x, y);
    } else {
      audioCtx.lineTo(x, y);
    }
    
    x += sliceWidth;
  }
  
  audioCtx.lineTo(audioCanvas.width, audioCanvas.height / 2);
  audioCtx.stroke();
  
  // Draw frequency bars
  audioAnalyser.getByteFrequencyData(audioDataArray);
  
  const barWidth = (audioCanvas.width / audioDataArray.length) * 2.5;
  let barX = 0;
  
  for (let i = 0; i < audioDataArray.length; i += 2) {
    const barHeight = (audioDataArray[i] / 255) * audioCanvas.height * 0.8;
    
    const gradient = audioCtx.createLinearGradient(0, audioCanvas.height - barHeight, 0, audioCanvas.height);
    gradient.addColorStop(0, "#4caf50");
    gradient.addColorStop(0.5, "#2196f3");
    gradient.addColorStop(1, "#9c27b0");
    
    audioCtx.fillStyle = gradient;
    audioCtx.fillRect(barX, audioCanvas.height - barHeight, barWidth, barHeight);
    
    barX += barWidth + 1;
  }
}

let lastDetectionResults = [];
let detectionHistory = [];

async function captureAndDetectAudio() {
  if (!isAudioDetecting || !audioContext || !audioAnalyser) return;
  
  try {
    // First try to use YAMNet server for accurate detection
    const useServer = true; // Set to false to use local frequency analysis
    
    if (useServer) {
      await captureAndSendToServer();
    } else {
      // Fallback to local frequency analysis
      await analyzeLocally();
    }
    
  } catch (error) {
    console.error('Audio capture error:', error);
    // Fallback to local analysis on error
    await analyzeLocally();
  }
}

async function captureAndSendToServer() {
  try {
    // Create a MediaRecorder to capture audio
    const mediaRecorder = new MediaRecorder(audioStream, { 
      mimeType: 'audio/webm;codecs=opus',
      audioBitsPerSecond: 128000
    });
    
    const audioChunks = [];
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };
    
    mediaRecorder.onstop = async () => {
      try {
        // Create blob from chunks
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        
        // Convert to WAV format for the server
        const arrayBuffer = await audioBlob.arrayBuffer();
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
        
        // Convert to WAV and encode as base64
        const wavBlob = await audioBufferToWav(audioBuffer);
        const base64Audio = await blobToBase64(wavBlob);
        
        console.log('Sending audio to YAMNet server...');
        
        // Send to YAMNet detection server
        const response = await fetch(AUDIO_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            audio: base64Audio
          })
        });
        
        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }
        
        const result = await response.json();
        console.log('YAMNet response:', result);
        
        if (result.success && result.detections && result.detections.length > 0) {
          displayAudioDetections(result.detections);
        } else {
          console.log('No detections from server, using local analysis');
          await analyzeLocally();
        }
        
      } catch (error) {
        console.error('Error processing audio for server:', error);
        await analyzeLocally();
      }
    };
    
    // Record for 1.5 seconds
    mediaRecorder.start();
    setTimeout(() => {
      if (mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
      }
    }, 1500);
    
  } catch (error) {
    console.error('MediaRecorder error:', error);
    await analyzeLocally();
  }
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function analyzeLocally() {
  // Get both frequency and time domain data
  const bufferLength = audioAnalyser.frequencyBinCount;
  const frequencyData = new Uint8Array(bufferLength);
  const timeDomainData = new Uint8Array(audioAnalyser.fftSize);
  
  audioAnalyser.getByteFrequencyData(frequencyData);
  audioAnalyser.getByteTimeDomainData(timeDomainData);
  
  // Calculate RMS volume (more accurate than average)
  let sumSquares = 0;
  for (let i = 0; i < timeDomainData.length; i++) {
    const normalized = (timeDomainData[i] - 128) / 128;
    sumSquares += normalized * normalized;
  }
  const rms = Math.sqrt(sumSquares / timeDomainData.length);
  const volumeLevel = rms * 100;
  
  // Calculate total frequency energy
  let frequencySum = 0;
  for (let i = 0; i < frequencyData.length; i++) {
    frequencySum += frequencyData[i];
  }
  const avgFrequency = frequencySum / frequencyData.length;
  
  console.log(`[Local] Volume: ${volumeLevel.toFixed(1)}, Freq Energy: ${avgFrequency.toFixed(1)}`);
  
  // Analyze with improved algorithm
  const detections = analyzeAudioAdvanced(frequencyData, timeDomainData, volumeLevel, avgFrequency);
  
  if (detections.length > 0) {
    console.log('[Local] Detections:', detections.map(d => `${d.type} (${d.confidence})`).join(', '));
    displayAudioDetections(detections);
  }
}

function analyzeAudioAdvanced(frequencyData, timeDomainData, volumeLevel, avgFrequency) {
  const detections = [];
  const binCount = frequencyData.length;
  
  console.log(`[Analysis] Volume: ${volumeLevel.toFixed(2)}, AvgFreq: ${avgFrequency.toFixed(2)}`);
  
  // Silence detection first - more lenient
  if (volumeLevel < 0.5 || avgFrequency < 3) {
    return [{
      type: "لا يوجد صوت",
      confidence: "0.95",
      color: "#bdbdbd"
    }];
  }
  
  // Very low sound - ambient - more lenient
  if (volumeLevel < 2 && avgFrequency < 8) {
    return [{
      type: "ضوضاء خلفية منخفضة",
      confidence: "0.70",
      color: "#9e9e9e"
    }];
  }
  
  // Divide into precise frequency bands (0-8kHz range, 2048 bins)
  // Each bin = ~3.9 Hz (assuming 16kHz sample rate / 4096 FFT)
  const bands = {
    subBass: { start: 0, end: Math.floor(binCount * 0.03), sum: 0 },      // 0-50 Hz
    bass: { start: Math.floor(binCount * 0.03), end: Math.floor(binCount * 0.09), sum: 0 },  // 50-150 Hz
    lowMid: { start: Math.floor(binCount * 0.09), end: Math.floor(binCount * 0.18), sum: 0 }, // 150-300 Hz
    mid: { start: Math.floor(binCount * 0.18), end: Math.floor(binCount * 0.35), sum: 0 },    // 300-600 Hz
    highMid: { start: Math.floor(binCount * 0.35), end: Math.floor(binCount * 0.55), sum: 0 },// 600-1000 Hz
    high: { start: Math.floor(binCount * 0.55), end: Math.floor(binCount * 0.75), sum: 0 },   // 1-1.5 kHz
    veryHigh: { start: Math.floor(binCount * 0.75), end: binCount, sum: 0 }                    // 1.5+ kHz
  };
  
  // Calculate energy in each band
  for (const [name, band] of Object.entries(bands)) {
    for (let i = band.start; i < band.end; i++) {
      band.sum += frequencyData[i];
    }
    band.avg = band.sum / (band.end - band.start);
  }
  
  // Calculate zero-crossing rate (indicates noisiness/pitch)
  let zeroCrossings = 0;
  for (let i = 1; i < timeDomainData.length; i++) {
    if ((timeDomainData[i] >= 128 && timeDomainData[i-1] < 128) ||
        (timeDomainData[i] < 128 && timeDomainData[i-1] >= 128)) {
      zeroCrossings++;
    }
  }
  const zcr = zeroCrossings / timeDomainData.length;
  
  // Calculate spectral centroid (frequency "center of mass")
  let spectralCentroid = 0;
  let totalEnergy = 0;
  for (let i = 0; i < frequencyData.length; i++) {
    const freq = (i * audioContext.sampleRate) / (2 * frequencyData.length);
    spectralCentroid += freq * frequencyData[i];
    totalEnergy += frequencyData[i];
  }
  spectralCentroid = totalEnergy > 0 ? spectralCentroid / totalEnergy : 0;
  
  // Calculate spectral rolloff (95% of energy cutoff frequency)
  let cumulativeEnergy = 0;
  let rolloffFreq = 0;
  const rolloffThreshold = totalEnergy * 0.95;
  for (let i = 0; i < frequencyData.length; i++) {
    cumulativeEnergy += frequencyData[i];
    if (cumulativeEnergy >= rolloffThreshold) {
      rolloffFreq = (i * audioContext.sampleRate) / (2 * frequencyData.length);
      break;
    }
  }
  
  console.log(`Volume:${volumeLevel.toFixed(1)}, ZCR:${zcr.toFixed(3)}, Centroid:${spectralCentroid.toFixed(0)}Hz, Rolloff:${rolloffFreq.toFixed(0)}Hz`);
  console.log(`Bands - SubBass:${bands.subBass.avg.toFixed(0)}, Bass:${bands.bass.avg.toFixed(0)}, LowMid:${bands.lowMid.avg.toFixed(0)}, Mid:${bands.mid.avg.toFixed(0)}, HighMid:${bands.highMid.avg.toFixed(0)}, High:${bands.high.avg.toFixed(0)}`);
  
  // Detection patterns based on advanced acoustic analysis
  
  // Human Voice: Strong in 300-3400Hz, spectral centroid 800-2500Hz, moderate ZCR
  const voiceScore = (bands.mid.avg * 0.35 + bands.highMid.avg * 0.45 + bands.high.avg * 0.2);
  const voiceRatio = (bands.mid.avg + bands.highMid.avg) / (bands.bass.avg + 1);
  
  console.log(`[Voice Check] Score: ${voiceScore.toFixed(1)}, Ratio: ${voiceRatio.toFixed(2)}, Centroid: ${spectralCentroid.toFixed(0)}, ZCR: ${zcr.toFixed(3)}`);
  
  if (voiceScore > 15 && volumeLevel > 3 && volumeLevel < 70 && 
      zcr > 0.08 && zcr < 0.40 && 
      spectralCentroid > 500 && spectralCentroid < 3000 &&
      bands.mid.avg > 10 && bands.highMid.avg > 10 &&
      voiceRatio > 1.0) {  // More mid/high than bass
    detections.push({
      type: "صوت بشري",
      confidence: Math.min(0.93, (voiceScore / 80) + (voiceRatio * 0.08) + 0.25).toFixed(2),
      color: "#2196f3"
    });
    console.log('✅ Voice detected!');
  }
  
  // Vehicle Engine: Very strong in bass (50-300Hz), rumbling pattern, low centroid
  const vehicleScore = (bands.bass.avg * 0.45 + bands.lowMid.avg * 0.35 + bands.subBass.avg * 0.2);
  const bassRatio = bands.bass.avg / (bands.mid.avg + 1);
  if (vehicleScore > 20 && volumeLevel > 8 &&
      bands.bass.avg > 18 && bands.lowMid.avg > 12 &&
      spectralCentroid < 600 &&  // Low frequency dominant
      bassRatio > 1.2 &&  // Much more bass than mid
      zcr < 0.28) {  // Low ZCR = sustained tones
    detections.push({
      type: "صوت مركبة",
      confidence: Math.min(0.95, (vehicleScore / 100) + (bassRatio * 0.08) + 0.35).toFixed(2),
      color: "#ff5722"
    });
  }
  
  // Chainsaw/Power Tool: Broad spectrum with emphasis on 150-1000Hz, high ZCR, mechanical signature
  const chainsawScore = (bands.lowMid.avg * 0.35 + bands.mid.avg * 0.4 + bands.highMid.avg * 0.25);
  const mechanicalSignature = (bands.lowMid.avg + bands.mid.avg + bands.highMid.avg) / 3;
  if (chainsawScore > 25 && volumeLevel > 12 &&
      zcr > 0.25 &&  // Very high zero-crossing = buzzing/grinding
      spectralCentroid > 350 && spectralCentroid < 1800 &&
      rolloffFreq > 1500 &&  // Broad spectrum
      bands.lowMid.avg > 20 && bands.mid.avg > 20 &&
      mechanicalSignature > 20) {
    detections.push({
      type: "صوت قطع أشجار",
      confidence: Math.min(0.92, (chainsawScore / 100) + (zcr * 0.5) + 0.30).toFixed(2),
      color: "#f44336"
    });
  }
  
  // Heavy Machinery: Deep rumble (50-600Hz) with consistent pattern, not as buzzy as chainsaw
  const machineryScore = (bands.bass.avg * 0.35 + bands.lowMid.avg * 0.4 + bands.mid.avg * 0.25);
  if (machineryScore > 22 && volumeLevel > 10 &&
      bands.bass.avg > 15 && bands.lowMid.avg > 18 &&
      spectralCentroid < 900 &&  // Lower than chainsaw
      zcr < 0.32 &&  // Lower than chainsaw
      !detections.some(d => d.type === "صوت قطع أشجار" || d.type === "صوت مركبة")) {
    detections.push({
      type: "صوت معدات ثقيلة",
      confidence: Math.min(0.90, (machineryScore / 100) + 0.33).toFixed(2),
      color: "#e91e63"
    });
  }
  
  // Gunshot: Very brief, very loud, broad spectrum, sharp attack
  const transientScore = volumeLevel + (bands.high.avg * 0.3) + (bands.veryHigh.avg * 0.2);
  if (volumeLevel > 45 && 
      bands.high.avg > 55 && bands.veryHigh.avg > 45 &&
      zcr > 0.35 &&  // Very high ZCR = sharp transient
      rolloffFreq > 5000 &&  // Very broad spectrum
      transientScore > 70) {
    detections.push({
      type: "أصوات طلقات نارية",
      confidence: Math.min(0.96, (transientScore / 200) + 0.50).toFixed(2),
      color: "#d32f2f"
    });
  }
  
  // Animal Sounds: Mid-high frequencies, different pattern from human speech
  const animalScore = (bands.highMid.avg * 0.35 + bands.high.avg * 0.4 + bands.veryHigh.avg * 0.25);
  if (animalScore > 15 && volumeLevel > 5 && volumeLevel < 60 &&
      zcr > 0.15 &&
      (spectralCentroid < 650 || spectralCentroid > 3200) &&  // Outside human speech range
      !detections.some(d => d.type === "صوت بشري") &&
      bands.highMid.avg > 12) {
    detections.push({
      type: "أصوات حيوانات",
      confidence: Math.min(0.86, (animalScore / 100) + 0.32).toFixed(2),
      color: "#4caf50"
    });
  }
  
  // If we have sound but no clear detection
  if (detections.length === 0 && volumeLevel >= 3) {
    if (avgFrequency < 12 || totalEnergy < 500) {
      detections.push({
        type: "ضوضاء خلفية",
        confidence: "0.72",
        color: "#9e9e9e"
      });
    } else {
      detections.push({
        type: "صوت غير محدد",
        confidence: Math.min(0.68, (volumeLevel / 100) + 0.28).toFixed(2),
        color: "#757575"
      });
    }
  }
  
  return detections;
}

function analyzeAudioFrequencies_OLD(frequencyData, avgVolume) {
  const detections = [];
  
  // More precise frequency band divisions (based on actual Hz ranges)
  const binCount = frequencyData.length;
  
  // Assuming 16kHz sample rate, each bin represents ~3.9 Hz (16000 / 4096)
  // Frequency ranges in bins:
  const subBass = Math.floor(binCount * 0.02);      // 0-20 Hz (subsonic)
  const bass = Math.floor(binCount * 0.08);         // 20-60 Hz (deep bass)
  const lowBass = Math.floor(binCount * 0.15);      // 60-120 Hz (bass)
  const lowMid = Math.floor(binCount * 0.25);       // 120-200 Hz (low-mid)
  const midLow = Math.floor(binCount * 0.35);       // 200-280 Hz (mid-low)
  const mid = Math.floor(binCount * 0.5);           // 280-400 Hz (mid)
  const midHigh = Math.floor(binCount * 0.65);      // 400-520 Hz (mid-high)
  const high = Math.floor(binCount * 0.8);          // 520-640 Hz (high)
  
  let subBassSum = 0, bassSum = 0, lowBassSum = 0, lowMidSum = 0;
  let midLowSum = 0, midSum = 0, midHighSum = 0, highSum = 0, veryHighSum = 0;
  let peakValue = 0;
  let peakBin = 0;
  
  // Calculate sums for each band
  for (let i = 0; i < binCount; i++) {
    const value = frequencyData[i];
    
    if (value > peakValue) {
      peakValue = value;
      peakBin = i;
    }
    
    if (i < subBass) subBassSum += value;
    else if (i < bass) bassSum += value;
    else if (i < lowBass) lowBassSum += value;
    else if (i < lowMid) lowMidSum += value;
    else if (i < midLow) midLowSum += value;
    else if (i < mid) midSum += value;
    else if (i < midHigh) midHighSum += value;
    else if (i < high) highSum += value;
    else veryHighSum += value;
  }
  
  // Calculate averages
  const subBassAvg = subBassSum / subBass;
  const bassAvg = bassSum / (bass - subBass);
  const lowBassAvg = lowBassSum / (lowBass - bass);
  const lowMidAvg = lowMidSum / (lowMid - lowBass);
  const midLowAvg = midLowSum / (midLow - lowMid);
  const midAvg = midSum / (mid - midLow);
  const midHighAvg = midHighSum / (midHigh - mid);
  const highAvg = highSum / (high - midHigh);
  const veryHighAvg = veryHighSum / (binCount - high);
  
  // Calculate spectral characteristics
  const lowFreqEnergy = (subBassAvg + bassAvg + lowBassAvg) / 3;
  const midFreqEnergy = (lowMidAvg + midLowAvg + midAvg) / 3;
  const highFreqEnergy = (midHighAvg + highAvg + veryHighAvg) / 3;
  
  // Calculate spectral centroid (frequency "center of mass")
  let weightedSum = 0;
  let totalEnergy = 0;
  for (let i = 0; i < binCount; i++) {
    weightedSum += i * frequencyData[i];
    totalEnergy += frequencyData[i];
  }
  const spectralCentroid = totalEnergy > 0 ? weightedSum / totalEnergy : 0;
  const centroidRatio = spectralCentroid / binCount;
  
  console.log(`Volume: ${avgVolume.toFixed(1)}, Low: ${lowFreqEnergy.toFixed(1)}, Mid: ${midFreqEnergy.toFixed(1)}, High: ${highFreqEnergy.toFixed(1)}, Centroid: ${centroidRatio.toFixed(3)}`);
  
  // Priority-based detection (most specific first)
  
  // 1. Gunshot detection (sudden spike with broad spectrum, high peak)
  if (peakValue > 150 && avgVolume > 60 && highFreqEnergy > 50) {
    detections.push({
      type: "أصوات طلقات نارية",
      confidence: Math.min(0.96, (peakValue / 255) * 0.85 + 0.25).toFixed(2),
      color: "#d32f2f"
    });
    return detections; // Return immediately for critical sound
  }
  
  // 2. Chainsaw/Power tool (distinctive mid-high buzz with consistent amplitude)
  if (lowMidAvg > 60 && midAvg > 55 && midHighAvg > 50 && avgVolume > 45 && avgVolume < 120) {
    const buzzPattern = (lowMidAvg + midAvg + midHighAvg) / 3;
    detections.push({
      type: "صوت قطع أشجار",
      confidence: Math.min(0.92, (buzzPattern / 255) * 0.8 + 0.28).toFixed(2),
      color: "#f44336"
    });
  }
  
  // 3. Vehicle engine (strong low frequencies 60-200 Hz, rumbling)
  if (bassAvg > 50 && lowBassAvg > 55 && lowMidAvg > 40 && avgVolume > 35) {
    const enginePattern = (bassAvg + lowBassAvg + lowMidAvg) / 3;
    // Ensure it's not confused with machinery
    if (!(midAvg > 55 && midHighAvg > 50)) {
      detections.push({
        type: "صوت مركبة",
        confidence: Math.min(0.93, (enginePattern / 255) * 0.85 + 0.25).toFixed(2),
        color: "#ff5722"
      });
    }
  }
  
  // 4. Heavy machinery (consistent low-mid frequencies, deeper than chainsaw)
  if (lowBassAvg > 60 && lowMidAvg > 50 && midLowAvg > 45 && avgVolume > 40) {
    // Check if it's not already a vehicle or chainsaw
    if (detections.length === 0) {
      const machineryPattern = (lowBassAvg + lowMidAvg + midLowAvg) / 3;
      detections.push({
        type: "صوت معدات ثقيلة",
        confidence: Math.min(0.90, (machineryPattern / 255) * 0.78 + 0.26).toFixed(2),
        color: "#e91e63"
      });
    }
  }
  
  // 5. Human voice (300-3400 Hz, concentrated in mid-high with harmonics)
  if (midAvg > 35 && midHighAvg > 40 && highAvg > 30 && centroidRatio > 0.35 && centroidRatio < 0.65 && avgVolume > 25 && avgVolume < 90) {
    // Voice has specific spectral shape - mid-high concentration
    const voicePattern = (midAvg + midHighAvg + highAvg) / 3;
    // Exclude if already detected machinery sounds
    if (!detections.some(d => d.type.includes("قطع") || d.type.includes("معدات"))) {
      detections.push({
        type: "صوت بشري",
        confidence: Math.min(0.88, (voicePattern / 255) * 0.75 + 0.25).toFixed(2),
        color: "#2196f3"
      });
    }
  }
  
  // 6. Animal sounds (varied mid-high frequencies, more irregular than human voice)
  if (midHighAvg > 35 && highAvg > 30 && avgVolume > 20 && avgVolume < 70) {
    // Animals tend to have higher frequencies than human voice
    if (centroidRatio > 0.5 && !detections.some(d => d.type.includes("بشري"))) {
      const animalPattern = (midHighAvg + highAvg + veryHighAvg) / 3;
      detections.push({
        type: "أصوات حيوانات",
        confidence: Math.min(0.83, (animalPattern / 255) * 0.7 + 0.23).toFixed(2),
        color: "#4caf50"
      });
    }
  }
  
  // 7. Wind/ambient noise (spread across spectrum with low amplitude)
  if (avgVolume > 12 && avgVolume < 32 && detections.length === 0) {
    const variance = Math.abs(lowFreqEnergy - midFreqEnergy) + Math.abs(midFreqEnergy - highFreqEnergy);
    if (variance < 40) { // Low variance = consistent ambient
      detections.push({
        type: "ضوضاء خلفية",
        confidence: Math.min(0.75, (avgVolume / 100) * 0.6 + 0.25).toFixed(2),
        color: "#9e9e9e"
      });
    }
  }
  
  // 8. Silence
  if (avgVolume < 12) {
    detections.push({
      type: "لا يوجد صوت",
      confidence: "0.95",
      color: "#bdbdbd"
    });
  }
  
  // If no clear detection but there's sound
  if (detections.length === 0 && avgVolume >= 12) {
    detections.push({
      type: "صوت غير محدد",
      confidence: Math.min(0.65, (avgVolume / 100) * 0.5 + 0.2).toFixed(2),
      color: "#757575"
    });
  }
  
  return detections;
}

function audioBufferToWav(audioBuffer) {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  
  const samples = audioBuffer.getChannelData(0);
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  
  // WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bitDepth / 8, true);
  view.setUint16(32, numChannels * bitDepth / 8, true);
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);
  
  // Write samples
  floatTo16BitPCM(view, 44, samples);
  
  return new Blob([buffer], { type: 'audio/wav' });
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

function floatTo16BitPCM(view, offset, input) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, input[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
}

function startAudioDetection() {
  console.log('Starting audio detection...');
  
  // Initial detection
  captureAndDetectAudio();
  
  // Continue detecting every 1.5 seconds
  audioDetectionInterval = setInterval(() => {
    captureAndDetectAudio();
  }, 1500);
}

function startAudioDetection_OLD() {
  // Backup: Frequency-based detection
  audioDetectionInterval = setInterval(() => {
    if (!isAudioDetecting || !audioAnalyser) return;
    
    // Get frequency and time domain data
    const frequencyData = new Uint8Array(audioAnalyser.frequencyBinCount);
    const timeDomainData = new Uint8Array(audioAnalyser.fftSize);
    audioAnalyser.getByteFrequencyData(frequencyData);
    audioAnalyser.getByteTimeDomainData(timeDomainData);
    
    // Calculate detailed frequency ranges
    const binCount = frequencyData.length;
    const veryLowRange = Math.floor(binCount * 0.05);   // 0-5% (20-100 Hz)
    const lowRange = Math.floor(binCount * 0.15);       // 5-15% (100-300 Hz)
    const lowMidRange = Math.floor(binCount * 0.3);     // 15-30% (300-600 Hz)
    const midRange = Math.floor(binCount * 0.5);        // 30-50% (600-1000 Hz)
    const highMidRange = Math.floor(binCount * 0.7);    // 50-70% (1000-1500 Hz)
    
    let veryLowSum = 0, lowSum = 0, lowMidSum = 0, midSum = 0, highMidSum = 0, highSum = 0;
    let totalSum = 0;
    let peakValue = 0;
    
    for (let i = 0; i < binCount; i++) {
      const value = frequencyData[i];
      totalSum += value;
      peakValue = Math.max(peakValue, value);
      
      if (i < veryLowRange) veryLowSum += value;
      else if (i < lowRange) lowSum += value;
      else if (i < lowMidRange) lowMidSum += value;
      else if (i < midRange) midSum += value;
      else if (i < highMidRange) highMidSum += value;
      else highSum += value;
    }
    
    // Calculate averages
    const avgVolume = totalSum / binCount;
    const veryLowAvg = veryLowSum / veryLowRange;
    const lowAvg = lowSum / (lowRange - veryLowRange);
    const lowMidAvg = lowMidSum / (lowMidRange - lowRange);
    const midAvg = midSum / (midRange - lowMidRange);
    const highMidAvg = highMidSum / (highMidRange - midRange);
    const highAvg = highSum / (binCount - highMidRange);
    
    // Calculate amplitude variation (for detecting sudden sounds)
    let amplitudeVariation = 0;
    for (let i = 1; i < timeDomainData.length; i++) {
      amplitudeVariation += Math.abs(timeDomainData[i] - timeDomainData[i-1]);
    }
    amplitudeVariation /= timeDomainData.length;
    
    const detections = [];
    
    // Human voice detection (mid-high frequencies, 300-3000 Hz)
    if (midAvg > 40 && highMidAvg > 35 && avgVolume > 25 && avgVolume < 100) {
      const voiceConfidence = Math.min(0.88, ((midAvg + highMidAvg) / 510) * 0.7 + 0.3);
      detections.push({
        type: "صوت بشري",
        confidence: voiceConfidence.toFixed(2),
        color: "#2196f3"
      });
    }
    
    // Vehicle sounds (dominant very low and low frequencies 20-300 Hz)
    if (veryLowAvg > 60 && lowAvg > 50 && avgVolume > 35) {
      const vehicleConfidence = Math.min(0.93, ((veryLowAvg + lowAvg) / 510) * 0.8 + 0.25);
      detections.push({
        type: "صوت مركبة",
        confidence: vehicleConfidence.toFixed(2),
        color: "#ff5722"
      });
    }
    
    // Heavy machinery/chainsaw (consistent low-mid frequencies with high amplitude)
    if (lowMidAvg > 70 && midAvg > 60 && avgVolume > 55 && amplitudeVariation > 5) {
      const machineryConfidence = Math.min(0.91, ((lowMidAvg + midAvg) / 510) * 0.75 + 0.3);
      detections.push({
        type: "صوت قطع أشجار",
        confidence: machineryConfidence.toFixed(2),
        color: "#f44336"
      });
    }
    
    // Heavy equipment (strong low frequencies with consistent pattern)
    if (lowAvg > 80 && lowMidAvg > 60 && avgVolume > 50 && amplitudeVariation < 8) {
      const equipmentConfidence = Math.min(0.89, ((lowAvg + lowMidAvg) / 510) * 0.7 + 0.28);
      detections.push({
        type: "صوت معدات ثقيلة",
        confidence: equipmentConfidence.toFixed(2),
        color: "#e91e63"
      });
    }
    
    // Gunshots (sudden high amplitude spike with high frequencies)
    if (peakValue > 180 && amplitudeVariation > 15 && highAvg > 80) {
      const gunshotConfidence = Math.min(0.95, (peakValue / 255) * 0.8 + 0.3);
      detections.push({
        type: "أصوات طلقات نارية",
        confidence: gunshotConfidence.toFixed(2),
        color: "#d32f2f"
      });
    }
    
    // Animal sounds (varied mid-high with moderate volume)
    if (midAvg > 45 && highMidAvg > 40 && avgVolume > 30 && avgVolume < 70 && !detections.some(d => d.type === "صوت بشري")) {
      const animalConfidence = Math.min(0.82, ((midAvg + highMidAvg) / 510) * 0.65 + 0.25);
      detections.push({
        type: "أصوات حيوانات",
        confidence: animalConfidence.toFixed(2),
        color: "#4caf50"
      });
    }
    
    // Wind/ambient noise (spread across all frequencies with low amplitude)
    if (avgVolume > 15 && avgVolume < 35 && detections.length === 0) {
      const noiseConfidence = Math.min(0.72, (avgVolume / 100) * 0.5 + 0.3);
      detections.push({
        type: "ضوضاء خلفية",
        confidence: noiseConfidence.toFixed(2),
        color: "#9e9e9e"
      });
    }
    
    // Silence
    if (avgVolume < 15 && peakValue < 30) {
      detections.push({
        type: "لا يوجد صوت",
        confidence: "0.95",
        color: "#bdbdbd"
      });
    }
    
    // Add to history for smoothing
    detectionHistory.push({ detections, timestamp: Date.now() });
    if (detectionHistory.length > 3) detectionHistory.shift();
    
    // Display most consistent detections
    if (detections.length > 0) {
      displayAudioDetections(detections);
      lastDetectionResults = detections;
    }
  }, 300); // Check every 300ms for better responsiveness
}

function displayAudioDetections(detections) {
  console.log('Displaying detections:', detections);
  
  if (!audioDetectionList) {
    console.error('audioDetectionList element not found!');
    return;
  }
  
  if (!detections || detections.length === 0) {
    audioDetectionList.innerHTML = '<div style="color: #999; padding: 12px; text-align: center;">جارٍ التحليل...</div>';
    return;
  }
  
  audioDetectionList.innerHTML = detections.map(det => `
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; margin-bottom: 8px; background: #f5f5f5; border-radius: 6px; border-right: 3px solid ${det.color};">
      <div>
        <strong style="color: ${det.color};">${det.type}</strong>
        <div style="font-size: 11px; color: #999; margin-top: 2px;">${new Date().toLocaleTimeString('ar-SA')}</div>
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <div style="font-size: 12px; color: #666;">الثقة: ${(det.confidence * 100).toFixed(0)}%</div>
        <div style="width: 60px; height: 6px; background: #e0e0e0; border-radius: 3px; overflow: hidden;">
          <div style="width: ${det.confidence * 100}%; height: 100%; background: ${det.color};"></div>
        </div>
      </div>
    </div>
  `).join('');
}
