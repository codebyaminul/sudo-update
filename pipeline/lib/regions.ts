// Map GDELT source-country names / ISO codes to the site's regions.

const REGION_BY_COUNTRY: Record<string, string> = {};
function add(region: string, names: string) {
  for (const n of names.split(",")) REGION_BY_COUNTRY[n.trim().toLowerCase()] = region;
}

add("Americas", "united states,us,usa,canada,ca,mexico,mx,brazil,br,argentina,ar,chile,cl,colombia,co,peru,pe,venezuela,ve,uruguay,uy,cuba,ecuador,bolivia,paraguay,jamaica,guatemala,honduras,panama,costa rica,dominican republic,haiti,puerto rico,trinidad and tobago");
add("Europe", "united kingdom,uk,gb,ireland,ie,france,fr,germany,de,spain,es,italy,it,portugal,pt,netherlands,nl,belgium,be,switzerland,ch,austria,at,sweden,se,norway,no,denmark,dk,finland,fi,poland,pl,ukraine,ua,russia,ru,greece,gr,czech republic,czechia,cz,hungary,hu,romania,ro,bulgaria,bg,serbia,rs,croatia,hr,slovakia,sk,slovenia,si,lithuania,lt,latvia,lv,estonia,ee,belarus,by,moldova,md,iceland,is,luxembourg,lu,malta,mt,cyprus,cy,bosnia and herzegovina,albania,north macedonia,montenegro,georgia,armenia,azerbaijan");
add("Middle East", "israel,il,palestine,ps,iran,ir,iraq,iq,saudi arabia,sa,united arab emirates,ae,qatar,qa,kuwait,kw,bahrain,bh,oman,om,yemen,ye,jordan,jo,lebanon,lb,syria,sy,turkey,turkiye,tr,egypt,eg");
add("Africa", "nigeria,ng,south africa,za,kenya,ke,ethiopia,et,ghana,gh,morocco,ma,algeria,dz,tunisia,tn,libya,ly,sudan,sd,south sudan,uganda,ug,tanzania,tz,rwanda,rw,senegal,sn,cameroon,cm,zimbabwe,zw,zambia,zm,mozambique,mz,angola,ao,democratic republic of the congo,congo,cd,somalia,so,mali,ml,niger,ne,burkina faso,ivory coast,cote d'ivoire,namibia,botswana,malawi,madagascar");
add("South Asia", "india,in,pakistan,pk,bangladesh,bd,sri lanka,lk,nepal,np,bhutan,bt,maldives,mv,afghanistan,af");
add("Asia", "china,cn,hong kong,hk,taiwan,tw,japan,jp,south korea,korea,kr,north korea,kp,singapore,sg,malaysia,my,indonesia,id,philippines,ph,thailand,th,vietnam,vn,cambodia,kh,laos,la,myanmar,mm,mongolia,mn,kazakhstan,kz,uzbekistan,uz,kyrgyzstan,tajikistan,turkmenistan");
add("Oceania", "australia,au,new zealand,nz,fiji,fj,papua new guinea,pg,samoa,tonga,vanuatu,solomon islands");

export function regionForCountry(country?: string | null): string {
  if (!country) return "Global";
  return REGION_BY_COUNTRY[country.trim().toLowerCase()] ?? "Global";
}

export const REGIONS = ["Global", "Asia", "South Asia", "Middle East", "Africa", "Europe", "Americas", "Oceania"] as const;
