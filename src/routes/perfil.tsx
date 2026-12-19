import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Camera, Pencil, Plus, Trophy, Gamepad2, Users, Search, ArrowLeft } from "lucide-react";
import { currentUser, newArrivals, consoles } from "@/lib/data";

export const Route = createFileRoute("/perfil")({ component: ProfilePage });
type Profile = { name: string; bio: string; country: string; avatar: string; cover: string; favorites: string[]; console: string };
const initial: Profile = { name: currentUser.name, bio: "", country: "", avatar: "", cover: "", favorites: [], console: "" };
function ProfilePage() {
  const [profile, setProfile] = useState<Profile>(initial);
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [choosing, setChoosing] = useState(false);
  useEffect(() => { try { const saved = localStorage.getItem("vyron-profile"); if (saved) setProfile({ ...initial, ...JSON.parse(saved) }); } catch {} setReady(true); }, []);
  useEffect(() => { if (ready) { try { localStorage.setItem("vyron-profile", JSON.stringify(profile)); } catch {} } }, [profile, ready]);
  const update = (patch: Partial<Profile>) => setProfile(p => ({ ...p, ...patch }));
  const upload = (file: File | undefined, key: "avatar" | "cover") => { if (!file || !file.type.startsWith("image/") || file.size > 2_000_000) return; const reader = new FileReader(); reader.onload = () => update({ [key]: String(reader.result) }); reader.readAsDataURL(file); };
  const panel = "rounded-2xl border border-white/10 bg-card/80 p-5";
  return <div className="mx-auto max-w-[1600px] space-y-9 px-6 pb-16 pt-6 lg:px-10">
    <div className="flex items-center gap-4"><Link to="/" className="rounded-xl border border-white/10 p-3"><ArrowLeft className="size-4" /></Link><Link to="/amigos" className="flex items-center gap-2 rounded-xl border border-white/10 bg-card px-4 py-3 text-sm text-muted-foreground"><Search className="size-4" /> Procurar perfil</Link></div>
    <header className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-950/60 to-card">
      <div className="relative h-52 bg-cover bg-center" style={profile.cover ? {backgroundImage: "url(" + profile.cover + ")"} : undefined}>
        <label className="absolute right-5 top-5 flex cursor-pointer items-center gap-2 rounded-xl bg-black/60 px-4 py-3 text-sm"><Camera className="size-4" /> Adicionar capa<input type="file" accept="image/*" className="sr-only" onChange={e=>upload(e.target.files?.[0],"cover")} /></label>
      </div>
      <div className="relative flex flex-wrap items-end gap-5 px-6 pb-6">
        <label className="relative -mt-16 flex size-32 cursor-pointer items-center justify-center overflow-hidden rounded-full border-4 border-violet-500 bg-gradient-to-br from-blue-800 to-violet-950 text-5xl font-black">{profile.avatar ? <img src={profile.avatar} alt="Avatar" className="size-full object-cover" /> : profile.name.slice(0,1).toUpperCase()}<span className="absolute bottom-1 right-2 rounded-full bg-violet-600 p-2"><Camera className="size-4" /></span><input type="file" accept="image/*" className="sr-only" onChange={e=>upload(e.target.files?.[0],"avatar")} /></label>
        <div className="min-w-0 flex-1"><h1 className="text-4xl font-black">{profile.name} <span className="text-xl text-muted-foreground">#{currentUser.tag}</span></h1><p className="mt-2 text-sm text-violet-300">{profile.country || "Escolher país"}</p><p className="mt-2 text-sm text-muted-foreground">{profile.bio || "Escreva uma bio — uma frase sobre você."}</p></div>
        <button onClick={()=>setEditing(!editing)} className="flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-bold"><Pencil className="size-4" /> Editar perfil</button>
      </div>
      {editing && <div className="grid gap-3 border-t border-white/10 p-6 md:grid-cols-3">{(["name","country","bio"] as const).map((key,i)=><label key={key} className="text-sm text-muted-foreground">{["Nome","País","Biografia"][i]}<input value={profile[key]} maxLength={key==="bio"?160:40} onChange={e=>update({[key]:e.target.value})} className="mt-2 w-full rounded-lg border border-white/10 bg-background p-3 text-foreground" /></label>)}<button onClick={()=>setEditing(false)} className="rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground">Salvar</button></div>}
      <div className="grid grid-cols-2 gap-4 border-t border-white/10 p-6 sm:grid-cols-4">{["Tempo de jogo","Jogos","Sessões","Conquistas"].map(label=><div key={label}><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{label}</p><p className="mt-2 text-3xl font-black">—</p></div>)}</div>
    </header>
    <section><div className="mb-4 flex justify-between"><h2 className="text-xl font-bold">Jogos favoritos</h2><button onClick={()=>setChoosing(!choosing)} className="text-sm font-bold text-violet-300">Escolher</button></div>
      {choosing && <div className={panel+" mb-4 flex flex-wrap gap-2"}>{newArrivals.map(g=><button key={g.id} onClick={()=>update({favorites:profile.favorites.includes(g.id)?profile.favorites.filter(id=>id!==g.id):[...profile.favorites,g.id].slice(0,6)})} className={"rounded-lg border px-3 py-2 text-sm "+(profile.favorites.includes(g.id)?"border-violet-400 bg-violet-950":"border-white/10")}>{g.title}</button>)}</div>}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">{Array.from({length:6},(_,i)=>{const g=newArrivals.find(g=>g.id===profile.favorites[i]);return <button key={i} onClick={()=>setChoosing(true)} className="relative flex aspect-[2/3] items-center justify-center overflow-hidden rounded-xl border border-dashed border-white/20 bg-card/30 transition hover:border-violet-400">{g?<img src={g.cover} alt={g.title} className="size-full object-cover"/>:<Plus className="size-6 text-muted-foreground"/>}</button>})}</div>
    </section>
    <div className="grid gap-6 xl:grid-cols-[1fr_300px]"><div className="space-y-6"><h2 className="text-xl font-bold">Conquistas</h2><div className={panel+" flex flex-wrap items-center gap-6"}><div className="flex size-20 items-center justify-center rounded-full border-4 border-violet-500/30"><Trophy className="size-8 text-violet-300"/></div><div className="flex-1"><p className="font-bold">Progresso do jogador</p><p className="text-sm text-muted-foreground">Aguardando sincronização das conquistas dos jogos.</p></div>{["Platina","Ouro","Prata","Bronze"].map(t=><div key={t} className="text-center text-xs text-muted-foreground"><Trophy className="mx-auto mb-2 size-5"/>{t}<p>—</p></div>)}</div>
    {["As mais raras","Últimas desbloqueadas","Por jogo"].map(t=><section key={t}><h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">{t}</h3><div className={panel+" text-sm text-muted-foreground"}>Nenhum dado sincronizado.</div></section>)}
    <section><div className="mb-3 flex justify-between"><h2 className="text-xl font-bold">Amigos</h2><Link to="/amigos" className="text-sm text-violet-300">Encontrar amigos</Link></div><div className={panel+" flex gap-3 text-sm text-muted-foreground"}><Users className="size-5"/> Procure alguém pelo nome e tag.</div></section>
    <section><h2 className="mb-3 text-xl font-bold">Jogando ultimamente</h2><div className={panel+" text-sm text-muted-foreground"}>A atividade aparecerá quando os dados de jogo forem sincronizados.</div></section></div>
    <aside className={panel+" h-fit space-y-6"}><div><h3 className="text-xs font-bold uppercase text-muted-foreground">Mais jogado</h3><p className="mt-3 text-sm">Sem dados sincronizados</p></div><div className="border-t border-white/10 pt-5"><h3 className="text-xs font-bold uppercase text-muted-foreground">Console favorito</h3><Gamepad2 className="mx-auto my-6 size-10 text-violet-300"/><select value={profile.console} onChange={e=>update({console:e.target.value})} className="w-full rounded-lg border border-white/10 bg-background p-2 text-sm"><option value="">Escolher console</option>{consoles.map(c=><option key={c.name}>{c.name}</option>)}</select></div><div className="border-t border-white/10 pt-5"><h3 className="text-xs font-bold uppercase text-muted-foreground">Console mais jogado</h3><p className="mt-3 text-sm">Sem dados sincronizados</p></div></aside></div>
  </div>;
}
