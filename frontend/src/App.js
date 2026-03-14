import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LunarCalendar from './components/LunarCalendar';
import './App.css';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LunarCalendar />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
