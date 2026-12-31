'use strict';
(function(global){
  function normalize(value){
    return String(value??'').normalize('NFKC').replace(/[يى]/g,'ی').replace(/ك/g,'ک')
      .replace(/[٠-٩]/g,d=>String(d.charCodeAt(0)-1632))
      .replace(/[۰-۹]/g,d=>String(d.charCodeAt(0)-1776))
      .replace(/[ًٌٍَُِّْ]/g,'').replace(/ـ/g,'')
      .replace(/[\u200c\u200d]/g,' ').replace(/\s+/g,' ').toLocaleLowerCase('fa').trim();
  }
  function tokens(value){return [...new Set(normalize(value).split(/[^\p{L}\p{N}]+/u).filter(x=>x.length>1||/^\d+$/u.test(x)))]}
  function fields(doc){
    const provisions=(doc.provisions||doc.articles||[]).map(p=>[p.number,p.number?'ماده '+p.number:'',p.text].join(' ')).join(' ');
    return {title:normalize(doc.title),number:normalize([doc.number,doc.documentNumber].join(' ')),body:normalize([doc.text,provisions].join(' ')),topics:normalize([...(doc.tags||[]),...(doc.topics||[])].join(' ')),source:normalize((doc.sources||[]).map(s=>[s.name,s.authority].join(' ')).join(' '))};
  }
  function build(documents){
    if(!Array.isArray(documents))throw new TypeError('documents must be an array');
    const entries=new Map(),postings=new Map(),prefixPostings=new Map();
    for(const doc of documents){
      const id=doc&&doc.id;
      if(typeof id!=='string'||!id.trim()||entries.has(id))throw new TypeError('documents must have a unique non-empty id');
      const f=fields(doc),all=[f.title,f.number,f.body,f.topics,f.source].join(' '),entry={id,fields:f,terms:new Map()};
      for(const token of tokens(all))entry.terms.set(token,(entry.terms.get(token)||0)+1);
      entries.set(id,entry);
      for(const token of entry.terms.keys()){
        if(!postings.has(token))postings.set(token,new Set());postings.get(token).add(id);
        const chars=Array.from(token);
        for(let length=2;length<chars.length;length++){
          const prefix=chars.slice(0,length).join('');
          if(!prefixPostings.has(prefix))prefixPostings.set(prefix,new Set());prefixPostings.get(prefix).add(id);
        }
      }
    }
    return {entries,postings,prefixPostings,size:entries.size};
  }
  function query(index,q){
    const needle=normalize(q),qs=tokens(needle);
    if(!qs.length)return [...index.entries.keys()].map(id=>({id,score:0}));
    let candidates=null;
    for(const token of qs){
      const posting=new Set(index.postings.get(token)||[]);
      for(const id of index.prefixPostings?.get(token)||[])posting.add(id);
      candidates=candidates===null?new Set(posting):new Set([...candidates].filter(id=>posting.has(id)));
      if(!candidates.size)return [];
    }
    const weights={title:8,number:7,topics:5,source:3,body:2},results=[];
    for(const id of candidates){
      const e=index.entries.get(id);let score=0;
      for(const token of qs){
        for(const [field,weight] of Object.entries(weights)){
          const value=e.fields[field];
          if(value.split(' ').includes(token))score+=weight;else if(value.includes(token))score+=Math.max(1,weight-2);
        }
        score+=(e.terms.get(token)||0);
      }
      if(e.fields.title===needle)score+=100;else if(e.fields.title.includes(needle))score+=20;
      // Preserve token-based recall, but prefer documents containing the complete phrase.
      if(e.fields.number===needle)score+=40;
      if(e.fields.body.includes(needle))score+=12;
      if(e.fields.topics.includes(needle))score+=8;
      results.push({id,score});
    }
    return results.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  }
  global.HoqooqyarSearch={normalize,build,query};
})(window);
