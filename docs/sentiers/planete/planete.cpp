// Lit un morceau de la planète OpenStreetMap (PBF) sur l'entrée standard et n'écrit que ce qui sert aux sentiers :
// Avec CHEMINS=1 : seulement les chemins à pied qui portent un nom (hors d'Europe, beaucoup de sentiers ne sont pas des itinéraires).
// r = itinéraires (à pied, ski de fond, ski de randonnée) ; w = leurs chemins, les pistes, les lits et les commerces ; n = points et lieux.
#include <protozero/pbf_reader.hpp>
#include <zlib.h>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
#include <arpa/inet.h>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <string_view>
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std; using sv=string_view; using R=protozero::pbf_reader;
typedef vector<pair<sv,sv>> Tags;
static FILE*out; static FILE*coords; static uint64_t N=0,W=0,L=0;
static const unordered_map<sv,unordered_set<sv>> LIEU={
{"place",{"city","town","village","hamlet"}},{"tourism",{"alpine_hut","wilderness_hut","hostel","camp_site","guest_house","hotel","chalet"}},
{"shop",{"convenience","supermarket","bakery"}},{"amenity",{"drinking_water","shelter"}},{"natural",{"peak","saddle","volcano"}},{"mountain_pass",{"yes"}}};
static const unordered_set<sv> GARDE={"name","name:fr","name:en","name:latin","int_name","website","contact:website","place","tourism","shop","amenity","shelter_type","natural","mountain_pass","ele","population","access","wikidata"};
static const bool CHEMINS=getenv("CHEMINS")!=nullptr;
static const unordered_set<sv> UTILE={"name","name:fr","name:en","name:latin","int_name","highway","sac_scale","trail_visibility","foot","hiking","operator","surface","footway","access","website","bicycle","mtb:scale","ref"};
static sv get(const Tags&t,sv k){for(auto&p:t)if(p.first==k)return p.second;return {};}
static bool has(sv v,const char*n){return v.find(n)!=sv::npos;}
static bool piste(const Tags&t){sv p=get(t,"piste:type");return has(p,"nordic")||has(p,"skitour");}
static bool sentier(const Tags&t){
  sv h=get(t,"highway"),n=get(t,"name"),f=get(t,"foot"),a=get(t,"access"),s=get(t,"surface"),k=get(t,"footway");
  if(n.empty()||f=="no"||f=="private"||((a=="private"||a=="no")&&f.empty()))return false;
  bool marche=!get(t,"sac_scale").empty()||!get(t,"trail_visibility").empty()||!get(t,"hiking").empty()||f=="designated";
  if(h=="path")return s!="asphalt"&&s!="concrete"&&s!="paving_stones";
  if(h=="track"||h=="bridleway")return marche||has(n,"rail")||has(n,"Walk")||has(n,"Hik")||has(n,"Sender");
  if(h=="footway"||h=="steps")return k!="sidewalk"&&k!="crossing"&&(marche||s=="ground"||s=="dirt"||s=="earth"||s=="gravel"||s=="unpaved"||s=="rock"||s=="sand"||s=="wood"||s=="grass"||s=="fine_gravel"||s=="compacted"||has(n,"rail")||has(n,"Track"));
  return false;}
static bool lieu(const Tags&t){
  bool named=!get(t,"name").empty();
  for(auto&[k,v]:t){auto i=LIEU.find(k);if(i==LIEU.end()||!i->second.count(v))continue;
    if(k=="shop"||v=="drinking_water"||v=="alpine_hut"||v=="wilderness_hut")return true;
    if(v=="shelter"){sv s=get(t,"shelter_type");if(s=="basic_hut"||s=="lean_to")return true;continue;}
    if(named)return true;}
  return false;}
static bool route(const Tags&t){sv r=get(t,"route"),y=get(t,"type");if(y!="route"&&y!="superroute")return piste(t);
  return has(r,"hiking")||has(r,"foot")||has(r,"walking")||has(r,"ski")||has(r,"piste")||has(r,"snowshoe")||piste(t);}
static void js(sv s){fputc('"',out);for(unsigned char c:s){if(c=='"'||c=='\\'){fputc('\\',out);fputc(c,out);}else if(c<32)fputc(' ',out);else fputc(c,out);}fputc('"',out);}
static void tagsOut(const Tags&t,bool all){fputc('{',out);bool f=true;for(auto&[k,v]:t){if(v.size()>400||(!all&&!(CHEMINS?UTILE:GARDE).count(k)))continue;if(!f)fputc(',',out);f=false;js(k);fputc(':',out);js(v);}fputs("}\n",out);}
struct Bits{uint8_t*p=nullptr;size_t n=0;void open(const char*f){int d=::open(f,O_RDONLY);if(d<0){perror(f);exit(2);}struct stat s;fstat(d,&s);n=s.st_size;p=(uint8_t*)mmap(0,n,PROT_READ,MAP_SHARED,d,0);}
 bool has(int64_t i){return p&&i>=0&&(size_t)(i>>3)<n&&(p[i>>3]>>(i&7)&1);}};
static Bits bits;
static void block(const string&raw){
  R pb(raw);vector<sv>st;vector<R>groups;int64_t gran=100,la=0,lo=0;
  while(pb.next())switch(pb.tag()){case 1:{R s=pb.get_message();while(s.next(1)){auto v=s.get_view();st.emplace_back(v.data(),v.size());}break;}
    case 2:groups.push_back(pb.get_message());break;case 17:gran=pb.get_int32();break;case 19:la=pb.get_int64();break;case 20:lo=pb.get_int64();break;default:pb.skip();}
  vector<char> hot(st.size()),way(st.size());for(size_t i=0;i<st.size();i++){hot[i]=LIEU.count(st[i]);way[i]=CHEMINS?st[i]=="highway":st[i]=="piste:type"||st[i]=="route";}
  Tags t;vector<int64_t>refs;
  for(auto&g:groups)while(g.next()){
    if(g.tag()==2){R d=g.get_message();protozero::iterator_range<R::const_sint64_iterator> ids,las,los;protozero::iterator_range<R::const_int32_iterator> kv;bool k=false;
      while(d.next())switch(d.tag()){case 1:ids=d.get_packed_sint64();break;case 8:las=d.get_packed_sint64();break;case 9:los=d.get_packed_sint64();break;case 10:kv=d.get_packed_int32();k=true;break;default:d.skip();}
      int64_t id=0,a=0,o=0;auto l=las.begin();auto m=los.begin();auto q=kv.begin(),qe=kv.end();
      for(auto i=ids.begin();i!=ids.end();++i,++l,++m){id+=*i;a+=*l;o+=*m;N++;bool h=false;t.clear();
        if(k)while(q!=qe){int32_t key=*q++;if(key==0)break;int32_t val=*q++;h|=hot[key];t.emplace_back(st[key],st[val]);}
        double y=(la+gran*a)*1e-9,z=(lo+gran*o)*1e-9;
        if(coords&&bits.has(id)){fwrite(&id,8,1,coords);int32_t f[2]={(int32_t)lround(y*1e7),(int32_t)lround(z*1e7)};fwrite(f,4,2,coords);}
        if(h&&!CHEMINS&&lieu(t)){fprintf(out,"%.5f\t%.5f\t",y,z);tagsOut(t,false);}
      }}
    else if(g.tag()==3||g.tag()==4){bool rel=g.tag()==4;R e=g.get_message();int64_t id=0;vector<uint32_t>ks,vs;t.clear();refs.clear();vector<int32_t>roles,types;bool h=false,p=false;
      while(e.next())switch(e.tag()){case 1:id=e.get_int64();break;case 2:{for(auto v:e.get_packed_uint32()){ks.push_back(v);h|=hot[v];p|=way[v];}break;}case 3:{for(auto v:e.get_packed_uint32())vs.push_back(v);break;}
        case 8:{if(rel){for(auto v:e.get_packed_int32())roles.push_back(v);}else{int64_t r=0;for(auto v:e.get_packed_sint64()){r+=v;refs.push_back(r);}}break;}
        case 9:{if(rel){int64_t r=0;for(auto v:e.get_packed_sint64()){r+=v;refs.push_back(r);}}else e.skip();break;}
        case 10:{if(rel){for(auto v:e.get_packed_int32())types.push_back(v);}else e.skip();break;}default:e.skip();}
      if(rel)L++;else W++;
      if(rel){if(!p)continue;for(size_t i=0;i<ks.size();i++)t.emplace_back(st[ks[i]],st[vs[i]]);if(!route(t))continue;
        fprintf(out,"%ld\t",id);bool f=true;for(size_t i=0;i<refs.size();i++)if(types[i]){fprintf(out,"%s%c%ld",f?"":",",types[i]==1?'w':'r',refs[i]);f=false;sv o=st[roles[i]];if(!o.empty()){fputc(':',out);for(char c:o.substr(0,24))if(c!=','&&c!=':'&&(unsigned char)c>31)fputc(c,out);}}
        fputc('\t',out);tagsOut(t,true);continue;}
      if(CHEMINS){if(rel||!p)continue;for(size_t i=0;i<ks.size();i++)t.emplace_back(st[ks[i]],st[vs[i]]);if(!sentier(t))continue;
        fprintf(out,"p\t%ld\t",id);for(size_t i=0;i<refs.size();i++)fprintf(out,"%s%ld",i?",":"",refs[i]);fputc('\t',out);tagsOut(t,false);continue;}
      bool need=bits.has(id);if(!need&&!h&&!p)continue;
      for(size_t i=0;i<ks.size();i++)t.emplace_back(st[ks[i]],st[vs[i]]);
      bool pi=p&&piste(t),li=h&&lieu(t);
      if(need||pi){fprintf(out,"%c\t%ld\t",pi?'p':'w',id);for(size_t i=0;i<refs.size();i++)fprintf(out,"%s%ld",i?",":"",refs[i]);fputc('\t',out);if(pi)tagsOut(t,true);else fputs("{}\n",out);}
      if(li&&refs.size()){fprintf(out,"l\t%ld\t%ld\t",id,refs[0]);tagsOut(t,false);}}
    else g.skip();}}
int main(int c,char**v){ // planete début fin sortie [bits] [coords]
  uint64_t start=strtoull(v[1],0,10),end=strtoull(v[2],0,10);
  out=fopen(v[3],"w");if(c>4&&strlen(v[4]))bits.open(v[4]);if(c>5)coords=fopen(v[5],"w");
  string buf;size_t pos=0;uint64_t base=start;vector<char>io(1<<20);
  auto fill=[&](size_t need){while(buf.size()-pos<need){if(pos>(64u<<20)){buf.erase(0,pos);base+=pos;pos=0;}size_t r=fread(io.data(),1,io.size(),stdin);if(!r)return false;buf.append(io.data(),r);}return true;};
  if(!fill(40))return 3;
  const string mark("\x0a\x07OSMData",9);size_t at; // Calage sur le premier bloc.
  for(;;){at=buf.find(mark,pos);if(at!=string::npos&&at>=4)break;if(at==string::npos){pos=buf.size()>16?buf.size()-16:0;if(!fill(buf.size()-pos+1000000)&&buf.find(mark,pos)==string::npos)return 3;}else pos=at+1;}
  pos=at-4;uint64_t first=base+pos,blocks=0;string raw;
  for(;;){if(base+pos>=end||!fill(4)){if(base+pos<end&&buf.size()-pos>0)return 4;break;}
    uint32_t hl;memcpy(&hl,&buf[pos],4);hl=ntohl(hl);if(hl>65536)return 5;if(!fill(4+hl))return 4;
    R h(&buf[pos+4],hl);int32_t ds=0;sv type;while(h.next())if(h.tag()==1){auto x=h.get_view();type=sv(x.data(),x.size());}else if(h.tag()==3)ds=h.get_int32();else h.skip();
    bool data=type=="OSMData";if(!fill(4+hl+ds))return 4;
    if(data){R b(&buf[pos+4+hl],ds);int32_t rs=0;protozero::data_view z;while(b.next())if(b.tag()==2)rs=b.get_int32();else if(b.tag()==3)z=b.get_view();else if(b.tag()==1){auto x=b.get_view();raw.assign(x.data(),x.size());}else b.skip();
      if(z.size()){raw.resize(rs);uLongf n=rs;if(uncompress((Bytef*)raw.data(),&n,(const Bytef*)z.data(),z.size())!=Z_OK||n!=(uLongf)rs)return 6;}
      block(raw);blocks++;}
    pos+=4+hl+ds;}
  fclose(out);if(coords)fclose(coords);
  printf("%lu %lu %lu %lu %lu %lu\n",first,base+pos,blocks,N,W,L);}
