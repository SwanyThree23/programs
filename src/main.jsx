import React from 'react'
import { createRoot } from 'react-dom/client'
import SeeWhyApp from './SeeWhyApp'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SeeWhyApp />
  </React.StrictMode>
)
