import {resolveCarRentalAvailability} from './car-rental-availability-adapter.js';

export const bases=[
  ['Larnaca','Larnaka','לרנקה'],['Paphos','Pafos','פאפוס'],['Ayia Napa','Ayia Napa','איה נאפה'],
  ['Protaras','Protaras','פרוטארס'],['Limassol','Limassol','לימסול'],['Nicosia','Nikozja','ניקוסיה'],
  ['Lefkara','Lefkara','לפקארה'],['Iskele','Iskele','איסקלה']
];
export function cityCode(value){
  const name=String(value||'').trim().toLowerCase();
  const match=bases.find(row=>row.some(v=>v.toLowerCase()===name));
  return (match?.[0]||name).toLowerCase().replace(/[ _]+/g,'-');
}
export function localBase(name,lang){
  return bases.find(r=>cityCode(r[0])===cityCode(name))?.[lang==='pl'?1:lang==='he'?2:0]||name;
}
export async function planCars(sb,city,start,end,passengers,north,lang,offers,options={}){
  const code=cityCode(city);
  if(!code||!start||!end||start>=end)return [];
  const kind=await sb.from('car_vehicle_kinds').select('id').eq('is_active',true).eq('code','car').single();
  if(kind.error||!kind.data?.id)throw Error('Missing car category');
  const result=await resolveCarRentalAvailability({
    mode:'hybrid',supabase:sb,legacyOffers:offers,pickupCityCode:code,returnCityCode:cityCode(options.returnCity||city),
    pickupDate:start,returnDate:end,pickupTime:options.pickupTime||'10:00',returnTime:options.returnTime||'10:00',fullInsurance:!!options.fullInsurance,
    pickupPlaceType:options.pickupPlaceType||'hotel',returnPlaceType:options.returnPlaceType||'hotel',passengers,language:lang,
    filters:{platform:'homepage',vehicleKindIds:[kind.data.id],...(north?{requireNorthAllowed:true}:{})}
  });
  if(result.renderMode!=='hybrid'||result.diagnostics?.some(d=>d.code==='MAPPED_READER_UNAVAILABLE'))throw Error('Availability offline');
  return result.renderedOffers.filter(o=>o.vehicle_kind_id===kind.data.id&&o.max_passengers>=passengers&&Number.isFinite(o.quote?.total)&&o.quote.total>0);
}
export async function transferList(sb){
  const [routes,places]=await Promise.all([
    sb.from('transport_routes').select('id,origin_location_id,destination_location_id,max_passengers').eq('is_active',true).order('sort_order'),
    sb.from('transport_locations').select('id,name,name_local,name_he,city_group').eq('is_active',true)
  ]);
  if(routes.error||places.error)throw Error('Transport offline');
  const byId=new Map(places.data.map(p=>[p.id,p]));
  return routes.data.map(r=>({...r,from:byId.get(r.origin_location_id),to:byId.get(r.destination_location_id)})).filter(r=>r.from&&r.to);
}
export function matchingRoutes(routes,city,passengers){
  return routes.filter(r=>(!r.max_passengers||r.max_passengers>=passengers)&&
    [r.from,r.to].some(p=>cityCode(p.city_group)===cityCode(city)));
}
