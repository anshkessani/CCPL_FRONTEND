export function Logo({ size = 36 }: { size?: number }) {
  return <img src="/logo.png" alt="" width={size} height={size} style={{ borderRadius: '50%', display: 'block', flex: 'none' }}/>
}

export function Brand({ sub, size = 38 }: { sub?: string; size?: number }) {
  return <div className="brand"><Logo size={size}/><div><b>Crescent Care</b>{sub && <small>{sub}</small>}</div></div>
}
