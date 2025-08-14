# Dronelss - Collaborative Ambient Soundwave Platform

A real-time collaborative platform where users can create, modify, and share ambient drone soundscapes with 3D visualizations. The platform features a living, evolving ambient track that builds up as users contribute their modifications.

## 🌟 Features

- **3D Soundwave Visualization**: Real-time 3D visualization using Three.js that responds to audio parameters
- **Ambient Drone Synthesis**: Web Audio API-powered synthesizer with multiple parameters
- **Real-time Collaboration**: Live updates across all connected users via Socket.IO
- **Patch System**: Save and load different sound configurations
- **Clean Minimalist UI**: Beautiful black, white, and grey design with smooth animations
- **Responsive Design**: Works seamlessly on desktop and mobile devices

## 🎵 Sound Parameters

- **Frequency**: Base oscillator frequency (50-800 Hz)
- **Modulation**: Frequency modulation depth
- **Reverb**: Reverb effect intensity
- **Delay**: Echo delay time
- **Filter**: Low-pass filter cutoff frequency
- **Volume**: Master volume control

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd dronelss
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

4. **In a new terminal, start the client development server**
   ```bash
   npm run dev:client
   ```

5. **Open your browser**
   - Backend: http://localhost:3001
   - Frontend: http://localhost:3000

## 🛠️ Development

### Project Structure

```
dronelss/
├── src/
│   ├── index.html          # Main HTML template
│   ├── index.js            # Main application logic
│   └── styles.css          # Styling and animations
├── server.js               # Express server with Socket.IO
├── webpack.config.js       # Webpack configuration
├── package.json            # Dependencies and scripts
└── README.md              # This file
```

### Available Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm run dev:client` - Start webpack dev server
- `npm run build` - Build production bundle

### Technology Stack

- **Frontend**: Vanilla JavaScript, Three.js, Web Audio API
- **Backend**: Node.js, Express, Socket.IO
- **Build Tools**: Webpack
- **Styling**: CSS3 with custom animations
- **Real-time**: Socket.IO for live collaboration

## 🎨 UI/UX Features

- **Minimalist Design**: Clean black, white, and grey color scheme
- **Smooth Animations**: CSS transitions and Three.js animations
- **Responsive Layout**: Adapts to different screen sizes
- **Interactive Controls**: Real-time parameter adjustment with visual feedback
- **Modal System**: Clean save/load interface for patches

## 🔧 Configuration

### Audio Settings

The platform uses Web Audio API with the following default configuration:
- Sample rate: 44.1 kHz
- FFT size: 256
- Buffer length: 2 seconds for reverb

### 3D Visualization

- **Grid Resolution**: 64x64 segments
- **Field of View**: 75 degrees
- **Camera Distance**: 5 units
- **Animation Speed**: Smooth 60fps rendering

## 🌐 Deployment

### Production Build

1. **Build the frontend**
   ```bash
   npm run build
   ```

2. **Start the production server**
   ```bash
   npm start
   ```

### Environment Variables

- `PORT`: Server port (default: 3001)
- `NODE_ENV`: Environment mode (development/production)

## 🤝 Contributing

The platform is designed for collaborative music creation:

1. **Join the Session**: Visit the website to join the current ambient session
2. **Modify Parameters**: Adjust sound parameters using the sliders
3. **Real-time Updates**: See changes reflected immediately across all users
4. **Save Patches**: Save interesting configurations for others to discover
5. **Load Patches**: Try out patches created by other users

## 🔮 Future Enhancements

- **Database Integration**: Persistent storage for patches
- **User Authentication**: User profiles and patch attribution
- **Advanced Synthesis**: More oscillator types and effects
- **Export Functionality**: Download audio and visualizations
- **Mobile App**: Native mobile application
- **Social Features**: Comments, ratings, and sharing

## 📱 Browser Compatibility

- Chrome 66+
- Firefox 60+
- Safari 11.1+
- Edge 79+

## 🎵 Audio Features

- **Oscillator**: Sine wave with frequency modulation
- **Filter**: Low-pass filter with adjustable cutoff
- **Delay**: Echo effect with configurable timing
- **Reverb**: Convolution reverb with custom impulse response
- **Analyser**: Real-time frequency analysis for visualization

## 🎨 Visual Features

- **3D Point Cloud**: Dynamic waveform representation
- **Real-time Updates**: Visualization responds to audio changes
- **Camera Movement**: Gentle orbiting camera for immersive experience
- **Color Gradients**: Dynamic color changes based on audio intensity
- **Smooth Animations**: 60fps rendering with optimized geometry

## 🚨 Troubleshooting

### Common Issues

1. **No Audio**: Ensure browser supports Web Audio API and user has interacted with the page
2. **Visualization Not Loading**: Check browser console for Three.js errors
3. **Connection Issues**: Verify server is running and ports are accessible
4. **Performance Issues**: Reduce browser tabs and close unnecessary applications

### Debug Mode

Enable debug logging by setting `localStorage.debug = 'dronelss'` in browser console.

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- Three.js community for 3D graphics library
- Web Audio API specification contributors
- Socket.IO for real-time communication
- Inter font family for beautiful typography

---

**Dronelss** - Where ambient music becomes a collaborative journey.

