import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './styles/index.css'
import { initTheme } from './ui/Theme'
initTheme()
createRoot(document.getElementById('root')!).render(<BrowserRouter><App/></BrowserRouter>)
