// External imports
import React, {useState, useEffect} from 'react';
import { csv, autoType  } from 'd3';

// Internal imports
import Dashboard from './Components/Dashboard'

// Styles
import './App.css';

const App = () => {
  // State variables
  const [generationData, setGenerationData] = useState([]);

  //
  // Effects
  //
  useEffect(() => {
    csv('./kaui.csv', autoType).then(data => {
    setGenerationData(data);
  })
  },[]);

  // 
  // Render
  //
  return (
    <Dashboard data={generationData}>
    </Dashboard>
  );
}

export default App;
