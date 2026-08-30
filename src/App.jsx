// src/App.jsx
import { Routes, Route } from 'react-router-dom';
import RoomAccess from './components/RoomAccess';
import Canvas from './components/Canvas';
import GameOver from './components/GameOver';

function App() {
  return (
    <Routes>
      <Route path="/" element={<RoomAccess />} />
      <Route path="/canvas" element={<Canvas />} />
      <Route path="/game-over" element={<GameOver />} />
    </Routes>
  );
}

export default App;