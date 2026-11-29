import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Landing from './Landing'
import { Toaster } from './ui/kit'

// Each portal loads only when it is opened.
const Member = lazy(() => import('./member/MemberPortal'))
const Hr = lazy(() => import('./hr/HrPortal'))
const Provider = lazy(() => import('./provider/ProviderPortal'))
const Partner = lazy(() => import('./partner/PartnerPortal'))

export default function App() {
  return (<>
    <Suspense fallback={<div className="page-loader" role="status" aria-label="Loading"><span className="spinner"/></div>}>
      <Routes>
        <Route path="/" element={<Landing/>}/>
        <Route path="/member/*" element={<Member/>}/>
        <Route path="/client/*" element={<Hr/>}/>
        <Route path="/hr" element={<Navigate to="/client" replace/>}/>
        <Route path="/provider/*" element={<Provider/>}/>
        <Route path="/partner/*" element={<Partner/>}/>
        <Route path="*" element={<Navigate to="/" replace/>}/>
      </Routes>
    </Suspense>
    <Toaster/>
  </>)
}
