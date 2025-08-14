import './styles.css';
import * as THREE from 'three';
import io from 'socket.io-client';

class DronelssApp {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.audioContext = null;
    this.oscillator = null;
    this.gainNode = null;
    this.filterNode = null;
    this.delayNode = null;
    this.reverbNode = null;
    this.reverbGainNode = null;
    this.dryGainNode = null;
    this.analyser = null;
    this.dataArray = null;
    this.waveformGeometry = null;
    this.waveformMaterial = null;
    this.waveformMesh = null;
    this.isPlaying = false;
    this.isMuted = false;
    this.currentPatch = null;
    this.socket = null;
    this.animationId = null;
    
    this.parameters = {
      frequency: 220,
      modulation: 0.5,
      reverb: 0.3,
      delay: 0.2,
      filter: 0.3,
      volume: 0.8
    };
    
    this.init();
  }
  
  async init() {
    try {
      this.initThreeJS();
      this.initSocket();
      this.initControls();
      this.initPatches();
      this.animate();
      
      // Add click listener to start audio after user interaction
      document.addEventListener('click', () => {
        console.log('🎯 User clicked - initializing audio...');
        if (!this.audioContext) {
          this.initAudio().then(() => {
            console.log('✅ Audio initialized successfully');
            this.startAudio();
          }).catch(error => {
            console.error('❌ Failed to initialize audio:', error);
          });
        }
      }, { once: true });
      
      // Also listen for any user interaction
      document.addEventListener('keydown', () => {
        if (!this.audioContext) {
          this.initAudio().then(() => {
            this.startAudio();
          });
        }
      }, { once: true });
      
    } catch (error) {
      console.error('Initialization error:', error);
    }
  }
  
  async initAudio() {
    // Create audio context
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    // Create nodes
    this.oscillator = this.audioContext.createOscillator();
    this.gainNode = this.audioContext.createGain();
    this.filterNode = this.audioContext.createBiquadFilter();
    this.delayNode = this.audioContext.createDelay();
    this.reverbNode = this.audioContext.createConvolver();
    this.analyser = this.audioContext.createAnalyser();
    
    // Configure analyser
    this.analyser.fftSize = 256;
    const bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(bufferLength);
    
    // Configure filter - always use lowpass
    this.filterNode.type = 'lowpass';
    this.filterNode.Q.value = 1; // Resonance
    
    // Configure delay
    this.delayNode.delayTime.value = 0.5;
    
    // Create simple reverb impulse response
    const sampleRate = this.audioContext.sampleRate;
    const length = sampleRate * 2; // 2 seconds
    const impulse = this.audioContext.createBuffer(2, length, sampleRate);
    
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.1));
      }
    }
    
    this.reverbNode.buffer = impulse;
    
    // Create reverb gain node for proper mixing
    this.reverbGainNode = this.audioContext.createGain();
    this.reverbGainNode.gain.value = 0;
    
    // Create dry/wet mix
    this.dryGainNode = this.audioContext.createGain();
    this.dryGainNode.gain.value = 1;
    
    // Connect nodes with proper routing
    this.oscillator.connect(this.filterNode);
    this.filterNode.connect(this.delayNode);
    this.delayNode.connect(this.reverbGainNode);
    this.reverbGainNode.connect(this.reverbNode);
    this.reverbNode.connect(this.gainNode);
    
    // Also connect dry signal
    this.filterNode.connect(this.dryGainNode);
    this.dryGainNode.connect(this.gainNode);
    
    this.gainNode.connect(this.analyser);
    this.analyser.connect(this.audioContext.destination);
    
    // Set initial values
    this.updateAudioParameters();
  }
  
  initThreeJS() {
    const container = document.getElementById('visualization');
    
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0a);
    
    // Camera
    this.camera = new THREE.PerspectiveCamera(
      75,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    this.camera.position.z = 5;
    
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(this.renderer.domElement);
    
    // Create waveform geometry
    this.createWaveformGeometry();
    
    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    this.scene.add(ambientLight);
    
    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(1, 1, 1);
    this.scene.add(directionalLight);
    
    // Handle window resize
    window.addEventListener('resize', () => this.onWindowResize());
  }
  
  createWaveformGeometry() {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const colors = [];
    
    // Create a grid of points for the waveform
    const segments = 64;
    const size = 4;
    
    for (let i = 0; i <= segments; i++) {
      for (let j = 0; j <= segments; j++) {
        const x = (i / segments - 0.5) * size;
        const z = (j / segments - 0.5) * size;
        const y = 0;
        
        vertices.push(x, y, z);
        
        // Create gradient color
        const intensity = 0.3 + 0.7 * (i / segments);
        colors.push(intensity, intensity, intensity);
      }
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    // Create material
    this.waveformMaterial = new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.8
    });
    
    // Create mesh
    this.waveformMesh = new THREE.Points(geometry, this.waveformMaterial);
    this.scene.add(this.waveformMesh);
  }
  
  updateWaveform() {
    if (!this.analyser || !this.waveformMesh) return;
    
    this.analyser.getByteFrequencyData(this.dataArray);
    
    const positions = this.waveformMesh.geometry.attributes.position.array;
    const colors = this.waveformMesh.geometry.attributes.color.array;
    
    const segments = 64;
    const size = 4;
    let vertexIndex = 0;
    
    for (let i = 0; i <= segments; i++) {
      for (let j = 0; j <= segments; j++) {
        const x = (i / segments - 0.5) * size;
        const z = (j / segments - 0.5) * size;
        
        // Get frequency data for this position
        const freqIndex = Math.floor((i + j) / 2);
        const amplitude = this.dataArray[freqIndex] / 255;
        
        // Create wave effect
        const waveHeight = amplitude * 2;
        const y = waveHeight * Math.sin(Date.now() * 0.001 + i * 0.1) * Math.cos(Date.now() * 0.001 + j * 0.1);
        
        positions[vertexIndex * 3] = x;
        positions[vertexIndex * 3 + 1] = y;
        positions[vertexIndex * 3 + 2] = z;
        
        // Update colors based on amplitude
        const intensity = 0.3 + 0.7 * amplitude;
        colors[vertexIndex * 3] = intensity;
        colors[vertexIndex * 3 + 1] = intensity;
        colors[vertexIndex * 3 + 2] = intensity;
        
        vertexIndex++;
      }
    }
    
    this.waveformMesh.geometry.attributes.position.needsUpdate = true;
    this.waveformMesh.geometry.attributes.color.needsUpdate = true;
  }
  
  initSocket() {
    this.socket = io('http://localhost:3001');
    
    this.socket.on('currentPatch', (patch) => {
      this.currentPatch = patch;
      this.parameters = { ...patch.parameters };
      this.updateUI();
      this.updateAudioParameters();
    });
    
    this.socket.on('patchUpdated', (patch) => {
      this.currentPatch = patch;
      this.parameters = { ...patch.parameters };
      this.updateUI();
      this.updateAudioParameters();
    });
    
    this.socket.on('patchSaved', (patch) => {
      this.addPatchToList(patch);
    });
    
    this.socket.on('allPatches', (patches) => {
      this.updatePatchesList(patches);
    });
  }
  
  initControls() {
    // Frequency control
    const frequencySlider = document.getElementById('frequency');
    const frequencyValue = document.getElementById('frequency-value');
    
    frequencySlider.addEventListener('input', (e) => {
      this.parameters.frequency = parseFloat(e.target.value);
      frequencyValue.textContent = `${this.parameters.frequency} Hz`;
      this.updateAudioParameters();
      this.socket.emit('updateParameters', { frequency: this.parameters.frequency });
    });
    
    // Modulation control
    const modulationSlider = document.getElementById('modulation');
    const modulationValue = document.getElementById('modulation-value');
    
    modulationSlider.addEventListener('input', (e) => {
      this.parameters.modulation = parseFloat(e.target.value);
      modulationValue.textContent = this.parameters.modulation.toFixed(2);
      this.updateAudioParameters();
      this.socket.emit('updateParameters', { modulation: this.parameters.modulation });
    });
    
    // Reverb control
    const reverbSlider = document.getElementById('reverb');
    const reverbValue = document.getElementById('reverb-value');
    
    reverbSlider.addEventListener('input', (e) => {
      this.parameters.reverb = parseFloat(e.target.value);
      reverbValue.textContent = this.parameters.reverb.toFixed(2);
      this.updateAudioParameters();
      this.socket.emit('updateParameters', { reverb: this.parameters.reverb });
    });
    
    // Delay control
    const delaySlider = document.getElementById('delay');
    const delayValue = document.getElementById('delay-value');
    
    delaySlider.addEventListener('input', (e) => {
      this.parameters.delay = parseFloat(e.target.value);
      delayValue.textContent = this.parameters.delay.toFixed(2);
      this.updateAudioParameters();
      this.socket.emit('updateParameters', { delay: this.parameters.delay });
    });
    
    // Filter control
    const filterSlider = document.getElementById('filter');
    const filterValue = document.getElementById('filter-value');
    
    filterSlider.addEventListener('input', (e) => {
      this.parameters.filter = parseFloat(e.target.value);
      filterValue.textContent = this.parameters.filter.toFixed(2);
      this.updateAudioParameters();
      this.socket.emit('updateParameters', { filter: this.parameters.filter });
    });
    

    
    // Volume control
    const volumeSlider = document.getElementById('volume');
    const volumeValue = document.getElementById('volume-value');
    
    volumeSlider.addEventListener('input', (e) => {
      this.parameters.volume = parseFloat(e.target.value);
      volumeValue.textContent = this.parameters.volume.toFixed(2);
      this.updateAudioParameters();
      this.socket.emit('updateParameters', { volume: this.parameters.volume });
    });
    
    // Action buttons
    document.getElementById('save-patch').addEventListener('click', () => {
      this.showSaveModal();
    });
    
    document.getElementById('randomize').addEventListener('click', () => {
      this.randomizeParameters();
    });
    
    document.getElementById('mute').addEventListener('click', () => {
      this.toggleMute();
    });
    
    // Modal controls
    document.getElementById('confirm-save').addEventListener('click', () => {
      this.savePatch();
    });
    
    document.getElementById('cancel-save').addEventListener('click', () => {
      this.hideSaveModal();
    });
  }
  

  
  updateAudioParameters() {
    if (!this.audioContext) return;
    
    // Update oscillator frequency
    if (this.oscillator) {
      this.oscillator.frequency.setValueAtTime(
        this.parameters.frequency,
        this.audioContext.currentTime
      );
    }
    
    // Update filter frequency with much wider range for audible effect
    if (this.filterNode) {
      // Filter range: 50 Hz to 8000 Hz for dramatic effect
      const filterFreq = 50 + (this.parameters.filter * 7950);
      this.filterNode.frequency.setValueAtTime(
        filterFreq,
        this.audioContext.currentTime
      );
      
      // Add some resonance for more dramatic effect
      this.filterNode.Q.setValueAtTime(
        0.5 + (this.parameters.filter * 10),
        this.audioContext.currentTime
      );
      
      // Update filter frequency display
      const filterFreqElement = document.querySelector('.filter-freq');
      if (filterFreqElement) filterFreqElement.textContent = `${Math.round(filterFreq)} Hz`;
    }
    
    // Update delay time
    if (this.delayNode) {
      this.delayNode.delayTime.setValueAtTime(
        this.parameters.delay * 2,
        this.audioContext.currentTime
      );
    }
    
    // Update reverb mix with proper dry/wet balance
    if (this.reverbGainNode && this.dryGainNode) {
      const reverbAmount = this.parameters.reverb;
      this.reverbGainNode.gain.setValueAtTime(
        reverbAmount,
        this.audioContext.currentTime
      );
      this.dryGainNode.gain.setValueAtTime(
        1 - reverbAmount,
        this.audioContext.currentTime
      );
    }
    
    // Update volume
    if (this.gainNode) {
      const volume = this.isMuted ? 0 : this.parameters.volume;
      this.gainNode.gain.setValueAtTime(
        volume,
        this.audioContext.currentTime
      );
    }
  }
  
  startAudio() {
    if (this.audioContext && this.oscillator && !this.isPlaying) {
      try {
        this.oscillator.start();
        this.isPlaying = true;
        console.log('🎵 Audio started successfully!');
        
        // Update UI to show audio is playing
        const muteButton = document.getElementById('mute');
        if (muteButton) {
          muteButton.textContent = 'Mute';
        }
        
        // Add visual feedback
        document.body.classList.add('audio-active');
        
        // Update audio status indicator
        const audioStatus = document.getElementById('audio-status');
        if (audioStatus) {
          audioStatus.classList.add('audio-active');
          const indicator = audioStatus.querySelector('.status-indicator');
          const text = audioStatus.querySelector('.status-text');
          if (indicator) indicator.textContent = '🔊';
          if (text) text.textContent = 'Audio Active - Adjust the sliders below';
        }
      } catch (error) {
        console.error('Failed to start audio:', error);
      }
    }
  }
  
  toggleMute() {
    this.isMuted = !this.isMuted;
    const muteButton = document.getElementById('mute');
    muteButton.textContent = this.isMuted ? 'Unmute' : 'Mute';
    this.updateAudioParameters();
  }
  
  randomizeParameters() {
    this.parameters.frequency = Math.random() * 750 + 50;
    this.parameters.modulation = Math.random();
    this.parameters.reverb = Math.random();
    this.parameters.delay = Math.random();
    this.parameters.filter = Math.random();
    this.parameters.volume = 0.5 + Math.random() * 0.5;
    
    this.updateUI();
    this.updateAudioParameters();
    this.socket.emit('updateParameters', this.parameters);
  }
  
  showSaveModal() {
    const modal = document.getElementById('save-modal');
    modal.classList.remove('hidden');
    document.getElementById('patch-name-input').focus();
  }
  
  hideSaveModal() {
    const modal = document.getElementById('save-modal');
    modal.classList.add('hidden');
    document.getElementById('patch-name-input').value = '';
  }
  
  savePatch() {
    const name = document.getElementById('patch-name-input').value.trim();
    if (!name) return;
    
    const patchData = {
      name: name,
      parameters: { ...this.parameters }
    };
    
    this.socket.emit('savePatch', patchData);
    this.hideSaveModal();
  }
  
  updateUI() {
    // Update sliders
    document.getElementById('frequency').value = this.parameters.frequency;
    document.getElementById('frequency-value').textContent = `${this.parameters.frequency} Hz`;
    
    document.getElementById('modulation').value = this.parameters.modulation;
    document.getElementById('modulation-value').textContent = this.parameters.modulation.toFixed(2);
    
    document.getElementById('reverb').value = this.parameters.reverb;
    document.getElementById('reverb-value').textContent = this.parameters.reverb.toFixed(2);
    
    document.getElementById('delay').value = this.parameters.delay;
    document.getElementById('delay-value').textContent = this.parameters.delay.toFixed(2);
    
    document.getElementById('filter').value = this.parameters.filter;
    document.getElementById('filter-value').textContent = this.parameters.filter.toFixed(2);
    
    // Update filter info display
    const filterFreq = 50 + (this.parameters.filter * 7950);
    const filterFreqElement = document.querySelector('.filter-freq');
    if (filterFreqElement) filterFreqElement.textContent = `${Math.round(filterFreq)} Hz`;
    
    document.getElementById('volume').value = this.parameters.volume;
    document.getElementById('volume-value').textContent = this.parameters.volume.toFixed(2);
    
    // Update patch info
    if (this.currentPatch) {
      document.getElementById('current-patch-name').textContent = this.currentPatch.name;
      document.getElementById('contributor-count').textContent = `${this.currentPatch.contributors.length} contributors`;
    }
  }
  
  initPatches() {
    // This will be populated by socket events
  }
  
  updatePatchesList(patches) {
    const patchesList = document.getElementById('patches-list');
    patchesList.innerHTML = '';
    
    patches.forEach(patch => {
      this.addPatchToList(patch);
    });
  }
  
  addPatchToList(patch) {
    const patchesList = document.getElementById('patches-list');
    
    const patchElement = document.createElement('div');
    patchElement.className = 'patch-item fade-in';
    patchElement.innerHTML = `
      <h4>${patch.name}</h4>
      <div class="patch-meta">
        <span>${new Date(patch.createdAt).toLocaleDateString()}</span>
        <span>${patch.contributors.length} contributors</span>
      </div>
    `;
    
    patchElement.addEventListener('click', () => {
      this.loadPatch(patch);
    });
    
    patchesList.appendChild(patchElement);
  }
  
  loadPatch(patch) {
    this.parameters = { ...patch.parameters };
    this.updateUI();
    this.updateAudioParameters();
    this.socket.emit('updateParameters', this.parameters);
  }
  
  onWindowResize() {
    const container = document.getElementById('visualization');
    this.camera.aspect = container.clientWidth / container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(container.clientWidth, container.clientHeight);
  }
  
  animate() {
    this.animationId = requestAnimationFrame(() => this.animate());
    
    // Update waveform
    this.updateWaveform();
    
    // Rotate camera slowly
    this.camera.position.x = Math.cos(Date.now() * 0.0005) * 5;
    this.camera.position.z = Math.sin(Date.now() * 0.0005) * 5;
    this.camera.lookAt(0, 0, 0);
    
    // Render
    this.renderer.render(this.scene, this.camera);
  }
  
  destroy() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    
    if (this.oscillator) {
      this.oscillator.stop();
    }
    
    if (this.audioContext) {
      this.audioContext.close();
    }
    
    if (this.renderer) {
      this.renderer.dispose();
    }
    
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new DronelssApp();
});

// Handle page unload
window.addEventListener('beforeunload', () => {
  // Cleanup will be handled by the app instance
});
