// Lit un morceau de la planète OpenStreetMap (PBF) sur l'entrée standard, à partir d'un octet quelconque.
#include <protozero/pbf_reader.hpp>
#include <zlib.h>
#include <fcntl.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <unistd.h>
#include <cstdio>
#include <cstring>
#include <string>
#include <string_view>
#include <unordered_map>
#include <unordered_set>
#include <vector>
#include <algorithm>
#include <arpa/inet.h>
using namespace std; using sv=string_view; using R=protozero::pbf_reader;
static const unordered_map<sv,unordered_set<sv>> NAMED={
{"tourism",{"museum","attraction","viewpoint","gallery","theme_park","zoo","aquarium"}},
{"historic",{"monument","castle","ruins","archaeological_site","city_gate","fort"}},
{"amenity",{"theatre","marketplace","boat_rental","dive_centre","restaurant","cafe","bar","pub","ice_cream","fast_food","public_bath","spa","sauna","cinema","ski_rental","ski_school","library","arts_centre"}},
{"leisure",{"park","garden","beach_resort","swimming_area","marina","water_park","fitness_centre","bowling_alley","miniature_golf","escape_game","amusement_arcade","golf_course","spa","sauna","ice_rink","playground","indoor_play","trampoline_park","dog_park","sports_centre","horse_riding","stadium","sports_hall"}},
{"natural",{"beach"}},{"shop",{"scuba_diving","water_sports","anime","collector","comics","games","video_games","model","ski","farm","travel_agency"}},
{"piste:type",{"sled","sleigh","nordic","hike","skitour","ice_skate","snow_park"}},
{"aerialway",{"zip_line"}},{"highway",{"via_ferrata"}},{"office",{"guide"}},{"craft",{"winery"}},{"man_made",{"windmill","watermill"}}};
static const unordered_map<sv,unordered_set<sv>> DAILY={{"shop",{"supermarket","convenience","bakery","pet"}},{"amenity",{"pharmacy","veterinary"}}};
static const char* SPORTS[]={"scuba","diving","canoe","kayak","sailing","surf","paddle","rowing","water_ski","wakeboard","swimming","free_flying","paragliding","parachuting","bungee","climbing","karting"};
static const char* FAME[]={"lego","pok","nintendo","disney","m&m","harry potter","ghibli","sanrio","hello kitty","hamleys","warhammer","funko","build-a-bear","playmobil","star wars","marvel"};
typedef vector<pair<sv,sv>> Tags;
static sv get(const Tags&t,sv k){for(auto&p:t)if(p.first==k)return p.second;return {};}
static bool has(sv v,const char*n){return v.find(n)!=sv::npos;}
static bool fame(sv v){string s(v);for(auto&c:s)c=tolower(c);for(auto f:FAME)if(has(s,f))return true;return false;}
static bool wanted(const Tags&t){
  bool named=!get(t,"name").empty();
  for(auto&[k,v]:t){
    auto d=DAILY.find(k); if(d!=DAILY.end()&&d->second.count(v))return true;
    if(!named)continue;
    auto n=NAMED.find(k); if(n!=NAMED.end()&&n->second.count(v))return true;
    if(k=="sport"){for(auto s:SPORTS)if(has(v,s))return true;}
    else if(k=="natural"&&v=="water"){sv w=get(t,"water");if(w=="lake"||w=="reservoir")return true;}
    else if(k=="historic"&&v=="memorial"){if(!get(t,"wikidata").empty())return true;}
    else if(k=="amenity"&&v=="place_of_worship"){if(!get(t,"wikidata").empty())return true;}
    else if(k=="leisure"&&v=="swimming_pool"){sv a=get(t,"access");if(a=="yes"||a=="public"||a=="permissive")return true;}
    else if(k=="shop"){if(v=="sports"&&has(get(t,"sport"),"ski"))return true;if(v=="rental"&&has(get(t,"rental"),"ski"))return true;
      if(fame(get(t,"name"))||fame(get(t,"brand")))return true;}
  }
  return false;}
static bool town(const Tags&t){sv p=get(t,"place");if(p.empty()||get(t,"name").empty())return false;
  if(p=="city"||p=="town")return true; if(p!="village"&&p!="municipality"&&p!="hamlet"&&p!="locality"&&p!="borough")return false;
  sv n=get(t,"population");int d=0;for(char c:n)if(isdigit((unsigned char)c))d++;else if(c!=' '&&c!=','&&c!='.')break;return d>=4;}
static bool junk(sv k){
  if(k.substr(0,5)=="name:")return !(k=="name:fr"||k=="name:en"||k=="name:latin"||k=="name:zh-Latn-pinyin"||k=="name:zh_pinyin"||k=="name:ja_rm"||k=="name:ja-Latn"||k=="name:ko-Latn"||k=="name:ko_rm");
  for(sv p:{"source","note","fixme","FIXME","description","tiger:","gnis:","building","roof","created_by","ref:","check_date","payment:","currency:","old_name","alt_name","official_name","wikipedia:","inscription","is_in","addr:country","toilets:","fuel:","brand:w","survey","import"})if(k.substr(0,p.size())==p)return true;return false;}
static FILE*out; 
static void js(sv s){fputc('"',out);for(unsigned char c:s){if(c=='"'||c=='\\'){fputc('\\',out);fputc(c,out);}else if(c<32)fputc(' ',out);else fputc(c,out);}fputc('"',out);}
static void tagsOut(const Tags&t){fputc('{',out);bool f=true;for(auto&[k,v]:t){if(junk(k)||v.size()>600)continue;if(!f)fputc(',',out);f=false;js(k);fputc(':',out);js(v);}fputs("}\n",out);}
struct Bits{uint8_t*p=nullptr;size_t n=0;void open(const char*f){int d=::open(f,O_RDONLY);if(d<0){perror(f);exit(2);}struct stat s;fstat(d,&s);n=s.st_size;p=(uint8_t*)mmap(0,n,PROT_READ,MAP_SHARED,d,0);}
 bool has(int64_t i){return p&&i>=0&&(size_t)(i>>3)<n&&(p[i>>3]>>(i&7)&1);}};
static Bits bits; static FILE*coords; static uint64_t N=0,W=0,L=0; static bool fail=false;
static void sampled(const vector<int64_t>&r,size_t most){size_t n=r.size();if(n<=most){for(size_t i=0;i<n;i++)fprintf(out,"%s%ld",i?",":"",r[i]);return;}
  for(size_t i=0;i<most;i++)fprintf(out,"%s%ld",i?",":"",r[i*n/most]);}
static void block(const string&raw){
  R pb(raw);vector<sv>st;vector<R>groups;int64_t gran=100,la=0,lo=0;
  while(pb.next())switch(pb.tag()){case 1:{R s=pb.get_message();while(s.next(1)){auto v=s.get_view();st.emplace_back(v.data(),v.size());}break;}
    case 2:groups.push_back(pb.get_message());break;case 17:gran=pb.get_int32();break;case 19:la=pb.get_int64();break;case 20:lo=pb.get_int64();break;default:pb.skip();}
  vector<char> hot(st.size());for(size_t i=0;i<st.size();i++)hot[i]=NAMED.count(st[i])||st[i]=="sport"||st[i]=="place";
  Tags t;vector<int64_t>refs;
  for(auto&g:groups)while(g.next()){
    if(g.tag()==2){R d=g.get_message();R::const_sint64_iterator*x=nullptr;(void)x;
      protozero::iterator_range<R::const_sint64_iterator> ids,las,los;protozero::iterator_range<R::const_int32_iterator> kv;bool k=false;
      while(d.next())switch(d.tag()){case 1:ids=d.get_packed_sint64();break;case 8:las=d.get_packed_sint64();break;case 9:los=d.get_packed_sint64();break;case 10:kv=d.get_packed_int32();k=true;break;default:d.skip();}
      int64_t id=0,a=0,o=0;auto l=las.begin();auto m=los.begin();auto q=kv.begin(),qe=kv.end();
      for(auto i=ids.begin();i!=ids.end();++i,++l,++m){id+=*i;a+=*l;o+=*m;N++;bool h=false;t.clear();
        if(k)while(q!=qe){int32_t key=*q++;if(key==0)break;int32_t val=*q++;h|=hot[key];t.emplace_back(st[key],st[val]);}
        double y=(la+gran*a)*1e-9,z=(lo+gran*o)*1e-9;
        if(coords&&bits.has(id)){int64_t r[1]={id};float f[2]={(float)y,(float)z};fwrite(r,8,1,coords);fwrite(f,4,2,coords);}
        if(h){bool p=town(t);if(p||wanted(t)){fprintf(out,"%c\t%ld\t%.6f\t%.6f\t",p?'p':'n',id,y,z);tagsOut(t);}}
      }}
    else if(g.tag()==1){fail=true;g.skip();}
    else if(g.tag()==3||g.tag()==4){bool rel=g.tag()==4;R e=g.get_message();int64_t id=0;vector<uint32_t>ks,vs;t.clear();refs.clear();vector<int32_t>roles;vector<int32_t>types;bool h=false;
      while(e.next())switch(e.tag()){case 1:id=e.get_int64();break;case 2:{for(auto v:e.get_packed_uint32()){ks.push_back(v);h|=hot[v];}break;}case 3:{for(auto v:e.get_packed_uint32())vs.push_back(v);break;}
        case 8:{if(rel){for(auto v:e.get_packed_int32())roles.push_back(v);}else{int64_t r=0;for(auto v:e.get_packed_sint64()){r+=v;refs.push_back(r);}}break;}
        case 9:{if(rel){int64_t r=0;for(auto v:e.get_packed_sint64()){r+=v;refs.push_back(r);}}else e.skip();break;}
        case 10:{if(rel){for(auto v:e.get_packed_int32())types.push_back(v);}else e.skip();break;}default:e.skip();}
      if(rel)L++;else W++;
      bool need=!rel&&bits.has(id);if(!h&&!need)continue;
      for(size_t i=0;i<ks.size();i++)t.emplace_back(st[ks[i]],st[vs[i]]);
      bool w=h&&wanted(t);if(!w&&!need)continue;
      if(rel){vector<int64_t>r;for(size_t i=0;i<refs.size();i++)if(types[i]==1&&st[roles[i]]!="inner")r.push_back(refs[i]);if(r.empty())continue;fprintf(out,"r\t%ld\t",id);sampled(r,12);}
      else{fprintf(out,"%c\t%ld\t",w?'w':'x',id);if(refs.size()>1&&refs.front()==refs.back())refs.pop_back();sampled(refs,8);}
      fputc('\t',out);if(w)tagsOut(t);else fputs("{}\n",out);}
    else g.skip();}}
int main(int c,char**v){ // planete début fin sortie [bits] [coords]   |  planete genre
  bool probe=c==2;uint64_t start=probe?0:strtoull(v[1],0,10),end=probe?~0ull:strtoull(v[2],0,10);
  if(!probe)out=fopen(v[3],"w");if(c>4&&strlen(v[4]))bits.open(v[4]);if(c>5)coords=fopen(v[5],"w");
  string buf;size_t pos=0;uint64_t base=start;vector<char>io(1<<20);
  auto fill=[&](size_t need){while(buf.size()-pos<need){if(pos>(64u<<20)){buf.erase(0,pos);base+=pos;pos=0;}size_t r=fread(io.data(),1,io.size(),stdin);if(!r)return false;buf.append(io.data(),r);}return true;};
  // Calage sur le premier bloc.
  if(!fill(40))return 3;
  size_t at;for(;;){at=buf.find(string("\x0a\x07OSMData",9),pos);if(at!=string::npos&&at>=4)break;if(at==string::npos){size_t keep=buf.size()>16?buf.size()-16:0;pos=keep;if(!fill(buf.size()-pos+1000000)&&buf.find(string("\x0a\x07OSMData",9),pos)==string::npos)return 3;}else pos=at+1;}
  pos=at-4;uint64_t first=base+pos,blocks=0;string raw;
  for(;;){if(base+pos>=end||!fill(4)){if(base+pos<end&&buf.size()-pos>0)return 4;break;}
    uint32_t hl;memcpy(&hl,&buf[pos],4);hl=ntohl(hl);if(hl>65536)return 5;if(!fill(4+hl))return 4;
    R h(&buf[pos+4],hl);int32_t ds=0;sv type;while(h.next())if(h.tag()==1){auto x=h.get_view();type=sv(x.data(),x.size());}else if(h.tag()==3)ds=h.get_int32();else h.skip();
    bool data=type=="OSMData";
    if(!fill(4+hl+ds))return 4;
    if(data){R b(&buf[pos+4+hl],ds);int32_t rs=0;protozero::data_view z;while(b.next())if(b.tag()==2)rs=b.get_int32();else if(b.tag()==3)z=b.get_view();else if(b.tag()==1){auto x=b.get_view();raw.assign(x.data(),x.size());}else b.skip();
      if(z.size()){raw.resize(rs);uLongf n=rs;if(uncompress((Bytef*)raw.data(),&n,(const Bytef*)z.data(),z.size())!=Z_OK||n!=(uLongf)rs)return 6;}
      if(probe){R p(raw);while(p.next())if(p.tag()==2){R g=p.get_message();g.next();printf("%d %lu\n",g.tag(),first);return 0;}else p.skip();}
      block(raw);blocks++;}
    pos+=4+hl+ds;}
  if(fail){fprintf(stderr,"noeuds non denses\n");return 7;}
  fclose(out);if(coords)fclose(coords);
  printf("%lu %lu %lu %lu %lu %lu\n",first,base+pos,blocks,N,W,L);}
