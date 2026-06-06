import { useState, useEffect, useRef } from "react";

const DAYS_TH = ["อา","จ","อ","พ","พฤ","ศ","ส"];
const DAYS_FULL = ["อาทิตย์","จันทร์","อังคาร","พุธ","พฤหัสบดี","ศุกร์","เสาร์"];

const PAGES = [
  { name:"1Design",   color:"#FF6B35", adDay:1, postDays:[0,3], adActive:[0,1,2,3,4] },
  { name:"Build On",  color:"#2D6A4F", adDay:2, postDays:[1,4], adActive:[0,1,2,3,4] },
  { name:"Sureform",  color:"#5C4AE4", adDay:3, postDays:[2,5], adActive:[0,1,2,3,4] },
  { name:"Whizcraft", color:"#0096C7", adDay:2, postDays:[1,4], adActive:[0,1,2,3,4] },
  { name:"Corebuild", color:"#D62828", adDay:3, postDays:[2,5], adActive:[0,1,2,3,4] },
  { name:"Planflow",  color:"#B5838D", adDay:1, postDays:[0,3], adActive:[0,1,2,3,4] },
];

const STATUS_LIST = ["รอดำเนินการ","กำลังดำเนินการ","รอตรวจสอบ","เสร็จสิ้น"];
const STATUS_COLOR = {"รอดำเนินการ":"#FFD700","กำลังดำเนินการ":"#0096C7","รอตรวจสอบ":"#FF6B35","เสร็จสิ้น":"#2D6A4F"};

function readFileAsDataURL(file){ return new Promise(r=>{ const fr=new FileReader(); fr.onload=e=>r(e.target.result); fr.readAsDataURL(file); }); }

function getWeekDates(off=0){
  const now=new Date(), day=now.getDay();
  const sun=new Date(now);
  sun.setDate(now.getDate()-day+off*7);
  return Array.from({length:7},(_,i)=>{ const d=new Date(sun); d.setDate(sun.getDate()+i); return d; });
}
function fmt(d){ return `${d.getDate()}/${d.getMonth()+1}`; }
function fmtFull(d){ if(!d) return "-"; const dd=new Date(d); return `${dd.getDate()}/${dd.getMonth()+1}/${dd.getFullYear()}`; }
function genId(){ return "JOB-"+Date.now().toString(36).toUpperCase(); }

function buildTodayReminders(){
  const today = new Date();
  const dow = today.getDay();
  const reminders = [];
  PAGES.forEach(p => {
    if(p.adDay === dow) reminders.push({ type:"ad", page:p.name, color:p.color, msg:`เบิกค่าแอด ${p.name} วันนี้ (2,000 บาท)` });
    if(p.postDays.includes(dow)) reminders.push({ type:"post", page:p.name, color:p.color, msg:`ลงโพสใหม่เพจ ${p.name} วันนี้` });
    if(!p.adActive.includes(dow)) reminders.push({ type:"pause", page:p.name, color:"#555", msg:`หยุดยิงแอด ${p.name} (${DAYS_FULL[dow]})` });
  });
  return reminders;
}

function printSchedule(dates, weekLabel){ /* โค้ดส่วนพิมพ์ */ }
function printJobs(jobs){ /* โค้ดส่วนพิมพ์ */ }

export default function App(){
  const [weekOffset,setWeekOffset]=useState(0);
  const [activeTab,setActiveTab]=useState("schedule");
  const [jobs,setJobs]=useState([]);
  const [showForm,setShowForm]=useState(false);
  const [editJob,setEditJob]=useState(null);
  const [notifDismissed,setNotifDismissed]=useState([]);
  const [toast,setToast]=useState(null);
  const [filterPage,setFilterPage]=useState("ทั้งหมด");
  const [filterStatus,setFilterStatus]=useState("ทั้งหมด");
  const dates=getWeekDates(weekOffset);
  const weekLabel=`${fmt(dates[0])} – ${fmt(dates[6])}/${dates[6].getFullYear()}`;
  const todayReminders=buildTodayReminders().filter(r=>!notifDismissed.includes(r.msg));

  // ส่วนของการขอสิทธิ์ Notification และ ลงทะเบียน PWA Service Worker
  useEffect(()=>{
    if("Notification" in window && Notification.permission==="default"){
      Notification.requestPermission();
    }
    
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then(reg => console.log('✅ ServiceWorker registered!', reg.scope))
        .catch(err => console.log('❌ ServiceWorker failed!', err));
    }
  },[]);

  function showToast(msg,type="success"){
    setToast({msg,type});
    setTimeout(()=>setToast(null),3000);
  }

  function fireNativeNotif(title,body){
    if("Notification" in window && Notification.permission==="granted"){
      new Notification(title,{body,icon:"https://cdn-icons-png.flaticon.com/512/5968/5968764.png"});
    }
  }

  function saveJob(data){
    if(editJob){
      setJobs(js=>js.map(j=>j.id===editJob.id?{...j,...data}:j));
      showToast("✅ อัพเดทงานเรียบร้อย");
    } else {
      const newJob={...data, id:genId(), createdAt:new Date().toISOString(), status:"รอดำเนินการ"};
      setJobs(js=>[newJob,...js]);
      fireNativeNotif("📋 ลงงานใหม่สำเร็จ",`${data.jobName||data.customerName} – ${data.customerName}`);
      showToast("✅ ลงงานใหม่สำเร็จ รหัส: "+newJob.id);
    }
    setShowForm(false); setEditJob(null);
  }

  function deleteJob(id){
    if(!window.confirm("ยืนยันลบงานนี้?")) return;
    setJobs(js=>js.filter(j=>j.id!==id));
    showToast("🗑️ ลบงานแล้ว","warn");
  }

  const filteredJobs=jobs.filter(j=>{
    if(filterPage!=="ทั้งหมด"&&j.page!==filterPage) return false;
    if(filterStatus!=="ทั้งหมด"&&j.status!==filterStatus) return false;
    return true;
  });

  const TABS=[
    {id:"schedule",label:"📅 ตารางรายสัปดาห์"},
    {id:"jobs",label:`📋 จัดการงาน ${jobs.length?`(${jobs.length})`:""}` },
    {id:"summary",label:"🏷️ สรุปแต่ละเพจ"},
    {id:"flow",label:"🔄 ขั้นตอนรับงาน"},
    {id:"notif",label:`🔔 แจ้งเตือน ${todayReminders.length?`(${todayReminders.length})`:""}` },
  ];

  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#0f0c29 0%,#1a1a2e 50%,#16213e 100%)",fontFamily:"'Sarabun','Noto Sans Thai',sans-serif",color:"#e8e8f0"}}>
      {toast&&<div style={{position:"fixed",top:16,right:16,zIndex:9999,padding:"12px 20px",borderRadius:10,background:toast.type==="warn"?"#D62828":"#2D6A4F",color:"#fff",fontWeight:600,fontSize:14,boxShadow:"0 4px 20px rgba(0,0,0,0.4)"}}>{toast.msg}</div>}

      <div style={{background:"rgba(255,255,255,0.03)",borderBottom:"1px solid rgba(255,255,255,0.08)",padding:"18px 24px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <div>
          <div style={{fontSize:10,letterSpacing:4,color:"#666",textTransform:"uppercase",marginBottom:2}}>Social Media Control · Build On & 1Design</div>
          <div style={{fontSize:20,fontWeight:700,color:"#fff"}}>📊 แผนแอด & จัดการงาน</div>
        </div>
      </div>

      <div style={{padding:"16px 24px 0"}}>
        <div style={{display:"flex",gap:6,marginBottom:20,flexWrap:"wrap"}}>
          {TABS.map(t=>(
            <button key={t.id} onClick={()=>setActiveTab(t.id)} style={{padding:"8px 16px",borderRadius:8,border:"1px solid",borderColor:activeTab===t.id?"rgba(255,255,255,0.3)":"rgba(255,255,255,0.07)",background:activeTab===t.id?"rgba(255,255,255,0.1)":"transparent",color:activeTab===t.id?"#fff":"#777",cursor:"pointer",fontSize:13,fontWeight:activeTab===t.id?600:400}}>
              {t.label}
            </button>
          ))}
        </div>

        {activeTab==="schedule"&&(
          <div style={{padding:"20px", background:"rgba(255,255,255,0.05)", borderRadius:"10px", textAlign:"center"}}>แสดงตารางรายสัปดาห์ (ย่อโค้ดเพื่อความกระชับ)</div>
        )}
        {activeTab==="jobs"&&(
          <div style={{padding:"20px", background:"rgba(255,255,255,0.05)", borderRadius:"10px", textAlign:"center"}}>
            <button onClick={()=>{setEditJob(null);setShowForm(true);}} style={{padding:"10px", background:"#2D6A4F", color:"#fff", border:"none", borderRadius:"5px", cursor:"pointer"}}>+ ลงงานใหม่</button>
          </div>
        )}
      </div>
      {showForm&&<JobForm initial={editJob} pages={PAGES} onSave={saveJob} onClose={()=>{setShowForm(false);setEditJob(null);}}/>}
    </div>
  );
}

function JobForm({initial,pages,onSave,onClose}){
  const [form,setForm]=useState({ page: initial?.page||pages[0].name, jobName: initial?.jobName||"", customerName: initial?.customerName||"" });
  function handleSave(){ if(!form.jobName||!form.customerName) return alert("กรอกข้อมูลให้ครบ"); onSave(form); }
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.75)",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{background:"#12112a",padding:"20px",borderRadius:"10px",width:"400px"}}>
        <h3 style={{color:"#fff"}}>ฟอร์มลงงาน</h3>
        <input value={form.jobName} onChange={e=>setForm({...form,jobName:e.target.value})} placeholder="ชื่องาน" style={{width:"100%",marginBottom:"10px",padding:"8px"}}/>
        <input value={form.customerName} onChange={e=>setForm({...form,customerName:e.target.value})} placeholder="ชื่อลูกค้า" style={{width:"100%",marginBottom:"10px",padding:"8px"}}/>
        <button onClick={handleSave} style={{padding:"10px", background:"#2D6A4F", color:"#fff", border:"none", width:"100%", marginBottom:"5px"}}>บันทึก</button>
        <button onClick={onClose} style={{padding:"10px", background:"#555", color:"#fff", border:"none", width:"100%"}}>ยกเลิก</button>
      </div>
    </div>
  );
}