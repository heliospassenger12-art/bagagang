// Tire de la planète OpenStreetMap l'accès en fauteuil : numéro, wheelchair, toilettes ; en plus le point et le nom des arrêts, toilettes et magasins de matériel.
#include <protozero/pbf_reader.hpp>
#include <arpa/inet.h>
#include <zlib.h>
#include <cstdio>
#include <cstring>
#include <string>
#include <string_view>
#include <vector>
using namespace std; using R=protozero::pbf_reader; using sv=string_view;
static FILE*out; static uint64_t N,W,L; static bool fail=false;
static const char* KEYS[]={"wheelchair","toilets:wheelchair","amenity","shop","railway","public_transport","name","highway","access","fee","opening_hours","brand","wheelchair:description","wheelchair:description:fr","changing_table","tactile_paving","phone","website","operator","parking_space"};
enum{WH,WT,AM,SH,RA,PT,NA,HI,AC,FE,OH,BR,WD,WF,CT,TP,PH,WE,OP,PS,NK};
static void clean(sv s,size_t most=160){size_t n=0;for(char c:s){if(n++>=most&&((c&0xC0)!=0x80))break;fputc((c=='\t'||c=='\n'||c=='\r')?' ':c,out);}}
static void one(char type,int64_t id,const sv*v,double la,double lo){
  bool toilet=v[AM]=="toilets"&&(v[WH]=="yes"||v[WH]=="designated"||v[WT]=="yes");
  bool medical=v[SH]=="medical_supply";
  bool stop=!v[WH].empty()&&(!v[RA].empty()||!v[PT].empty()||v[HI]=="bus_stop");
  char k=toilet?'t':medical?'m':stop?'s':'-';
  if(k=='-'&&v[WH].empty()&&v[WT].empty())return;
  if(k=='-'&&(v[HI].size()||v[AM]=="parking_space"))return;
  fprintf(out,"%c%ld\t",type,id);clean(v[WH],20);fputc('\t',out);clean(v[WT],20);fputc('\t',out);fputc(k,out);
  if(k!='-'){fprintf(out,"\t%.5f\t%.5f\t",la,lo);clean(v[NA]);fputc('\t',out);
    clean(k=='s'?(v[RA].empty()?v[PT]:v[RA]):v[AC],30);fputc('\t',out);clean(v[FE],10);fputc('\t',out);clean(v[OH]);fputc('\t',out);clean(v[PH],40);fputc('\t',out);clean(v[WE]);fputc('\t',out);clean(v[BR],40);}
  else {fputc('\t',out);clean(v[WF].empty()?v[WD]:v[WF],200);}
  fputc('\n',out);}
static void block(const string&raw){R b(raw);vector<sv>st;vector<sv>groups;int32_t gran=100;int64_t la0=0,lo0=0;
  while(b.next())switch(b.tag()){case 1:{R s=b.get_message();while(s.next(1)){auto v=s.get_view();st.emplace_back(v.data(),v.size());}break;}
    case 2:{auto v=b.get_view();groups.emplace_back(v.data(),v.size());break;}case 17:gran=b.get_int32();break;case 19:la0=b.get_int64();break;case 20:lo0=b.get_int64();break;default:b.skip();}
  vector<int8_t>key(st.size(),-1);bool any=false;for(size_t i=0;i<st.size();i++)for(int k=0;k<NK;k++)if(st[i]==KEYS[k]){key[i]=k;any|=k<=WT||k==AM||k==SH;}
  sv v[NK];
  for(auto gv:groups){R g(gv.data(),gv.size());while(g.next()){
    if(g.tag()==2){R d=g.get_message();protozero::iterator_range<R::const_sint64_iterator>ids,las,los;protozero::iterator_range<R::const_int32_iterator>kv;bool k=false;
      while(d.next())switch(d.tag()){case 1:ids=d.get_packed_sint64();break;case 8:las=d.get_packed_sint64();break;case 9:los=d.get_packed_sint64();break;case 10:kv=d.get_packed_int32();k=true;break;default:d.skip();}
      if(!any||!k){N+=ids.size();continue;}
      int64_t id=0,la=0,lo=0;auto a=las.begin(),o=los.begin();auto q=kv.begin(),qe=kv.end();
      for(auto x:ids){id+=x;la+=*a++;lo+=*o++;N++;bool h=false;
        while(q!=qe){int32_t kk=*q++;if(!kk)break;int32_t vv=*q++;int8_t w=key[kk];if(w>=0){if(!h)for(auto&z:v)z=sv();h=true;v[w]=st[vv];}}
        if(h)one('n',id,v,(la0+gran*la)*1e-9,(lo0+gran*lo)*1e-9);}}
    else if(g.tag()==1){fail=true;g.skip();}
    else if(g.tag()==3||g.tag()==4){bool rel=g.tag()==4;if(rel)L++;else W++;R e=g.get_message();if(!any)continue;int64_t id=0;vector<uint32_t>ks;size_t n=0;for(auto&z:v)z=sv();bool h=false;
      while(e.next())switch(e.tag()){case 1:id=e.get_int64();break;case 2:for(auto x:e.get_packed_uint32()){ks.push_back(x);h|=key[x]>=0;}break;
        case 3:if(h)for(auto x:e.get_packed_uint32()){if(key[ks[n]]>=0)v[key[ks[n]]]=st[x];n++;}else e.skip();break;default:e.skip();}
      if(h)one(rel?'r':'w',id,v,0,0);}
    else g.skip();}}}
int main(int c,char**v){uint64_t start=strtoull(v[1],0,10),end=strtoull(v[2],0,10);out=fopen(v[3],"w");
  string buf;size_t pos=0;uint64_t base=start;vector<char>io(1<<20);
  auto fill=[&](size_t need){while(buf.size()-pos<need){if(pos>(64u<<20)){buf.erase(0,pos);base+=pos;pos=0;}size_t r=fread(io.data(),1,io.size(),stdin);if(!r)return false;buf.append(io.data(),r);}return true;};
  if(!fill(40))return 3;
  size_t at;for(;;){at=buf.find(string("\x0a\x07OSMData",9),pos);if(at!=string::npos&&at>=4)break;if(at==string::npos){size_t keep=buf.size()>16?buf.size()-16:0;pos=keep;if(!fill(buf.size()-pos+1000000)&&buf.find(string("\x0a\x07OSMData",9),pos)==string::npos)return 3;}else pos=at+1;}
  pos=at-4;uint64_t first=base+pos,blocks=0;string raw;
  for(;;){if(base+pos>=end||!fill(4)){if(base+pos<end&&buf.size()-pos>0)return 4;break;}
    uint32_t hl;memcpy(&hl,&buf[pos],4);hl=ntohl(hl);if(hl>65536)return 5;if(!fill(4+hl))return 4;
    R h(&buf[pos+4],hl);int32_t ds=0;sv type;while(h.next())if(h.tag()==1){auto x=h.get_view();type=sv(x.data(),x.size());}else if(h.tag()==3)ds=h.get_int32();else h.skip();
    bool data=type=="OSMData";if(!fill(4+hl+ds))return 4;
    if(data){R b(&buf[pos+4+hl],ds);int32_t rs=0;protozero::data_view z;while(b.next())if(b.tag()==2)rs=b.get_int32();else if(b.tag()==3)z=b.get_view();else if(b.tag()==1){auto x=b.get_view();raw.assign(x.data(),x.size());}else b.skip();
      if(z.size()){raw.resize(rs);uLongf n=rs;if(uncompress((Bytef*)raw.data(),&n,(const Bytef*)z.data(),z.size())!=Z_OK||n!=(uLongf)rs)return 6;}
      block(raw);blocks++;}
    pos+=4+hl+ds;}
  if(fail)return 7;fclose(out);printf("%lu %lu %lu %lu %lu %lu\n",first,base+pos,blocks,N,W,L);}
