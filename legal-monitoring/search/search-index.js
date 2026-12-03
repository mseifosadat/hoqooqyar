'use strict';
(function(global){
  function normalize(value){
    return String(value??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک')
      .replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
      .replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776))
      .replace(/[ًٌٍَُِّْ]/g,'').replace(/ـ/g,'')
      .replace(/[\u200c\u200d]/g,' ').replace(/\s+/g,' ').toLocaleLowerCase('fa').trim();
  }
  function tokens(value){return normalize(value).split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>1)}
  function fields(doc){
    const provisions=(doc.provisions||doc.articles||[]).map(p=>[p.number,p.text].join(' ')).join(' ');
    return {
      title:normalize(doc.title), number:normalize([doc.number,doc.documentNumber].join(' ')),
      body:normalize([doc.text,provisions].join(' ')),
      topics:normalize([...(doc.tags||[]),...(doc.topics||[])].join(' ')),
      source:normalize((doc.sources||[]).map(s=>[s.name,s.authority].join(' ')).join(' '))
    };
  }
  function build(documents){
    const entries=new Map(), postings=new Map();
    for(const doc of documents){
      const f=fields(doc), all=[f.title,f.number,f.body,f.topics,f.source].join(' ');
      const entry={id:doc.id,fields:f,terms:new Map()};
      for(const token of tokens(all))entry.terms.set(token,(entry.terms.get(token)||0)+1);
      entries.set(doc.id,entry);
      for(const token of entry.terms.keys()){
        if(!postings.has(token))postings.set(token,new Set());
        postings.get(token).add(doc.id);
      }
    }
    return {entries,postings,size:documents.length};
  }
  function query(index,q){
    const needle=normalize(q);
    if(!needle)return [...index.entries.keys()].map(id=>({id,score:0}));
    const qs=tokens(needle), candidates=new Set();
    for(const token of qs)for(const id of (index.postings.get(token)||[]))candidates.add(id);
    const exact=[];
    for(const [id,e] of index.entries){
      if(candidates.size && !candidates.has(id))continue;
      let score=0;
      if(e.fields.title===needle)score+=100;
      if(e.fields.title.includes(needle))score+=35;
      if(e.fields.number.includes(needle))score+=30;
      if(e.fields.topics.includes(needle))score+=12;
      if(e.fields.source.includes(needle))score+=8;
      if(e.fields.body.includes(needle))score+=10;
      for(const token of qs)score+=(e.terms.get(token)||0)*2;
      if(score>0)exact.push({id,score});
    }
    return exact.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  }
  global.HoqooqyarSearch={normalize,build,query};
})(window);
