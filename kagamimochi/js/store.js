// 棚：この端末に保存し、使えるときは本人専用のデータベースにも写す
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export const store={items:get('mochi.shelf',[]),draft:get('mochi.draft',null),onchange:null,
  setDraft(d){this.draft=d;put('mochi.draft',d)},
  keep(){put('mochi.shelf',this.items)},
  save(r){const i=this.items.findIndex(x=>x.id===r.id);r.dirty=1;if(i>=0)this.items[i]=r;else this.items.unshift(r);this.keep();this.push()},
  remove(id){this.items=this.items.filter(x=>x.id!==id);const g=get('mochi.gone',[]);g.push(id);put('mochi.gone',g);this.keep();this.push()},
  async push(){if(!this.path||this.busy)return;this.busy=1;try{for(const id of get('mochi.gone',[])){await this.db.doc(this.path+'/'+id).delete();put('mochi.gone',get('mochi.gone',[]).filter(x=>x!==id))}
      for(const r of this.items.filter(x=>x.dirty)){const{dirty,...d}=r;await this.db.doc(this.path+'/'+r.id).set({json:JSON.stringify(d),at:d.at});if(this.items.includes(r))delete r.dirty;this.keep()}}catch(e){console.warn('棚の同期に失敗',e)}this.busy=0},
  async connect(){try{const[db,user]=await Promise.all([window.claude?.use?.('db'),window.claude?.use?.('user')]);if(!db||!user)return;const id=await user.id();if(!id)return;this.db=db;this.path='data/users/'+id;
      const s=await db.collection(this.path).get(),gone=new Set(get('mochi.gone',[])),far=[];for(const d of s.docs){try{if(!gone.has(d.id))far.push(JSON.parse(d.data().json))}catch{}}
      const ids=new Set(far.map(r=>r.id)),mine=this.items.filter(r=>r.dirty||(s.metadata?.fromCache&&!ids.has(r.id))),m=new Set(mine.map(r=>r.id));
      this.items=[...mine,...far.filter(r=>!m.has(r.id))].sort((a,b)=>b.at-a.at);this.keep();this.onchange?.();this.push()}catch(e){console.warn('棚の読み込みに失敗',e)}}};
