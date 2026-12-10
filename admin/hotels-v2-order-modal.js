/* Exact native hotel order modal; legacy controls and financial invariants are not bypassed. */
(function(root){
 'use strict';
 const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
 let generation=0;
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=String(text);return n;};
 const money=(v,c)=>v!=null&&Number.isFinite(Number(v))&&/^[A-Z]{3}$/.test(c||'')?new Intl.NumberFormat('en-GB',{style:'currency',currency:c}).format(Number(v)):'—';
 const label=v=>typeof v==='string'?v:(v?.en||v?.pl||v?.he||'—');
 function card(title,rows){const c=el('section','hv2-admin-card');c.append(el('h4','',title));const dl=el('dl');for(const [k,v] of rows){const row=el('div');row.append(el('dt','',k),el('dd','',v??'—'));dl.append(row);}c.append(dl);return c;}
 function button(text,primary=false){const b=el('button',primary?'btn-primary':'btn-secondary',text);b.type='button';return b;}
 async function open({booking,property,client,refresh}){
  const modal=document.getElementById('hotelBookingDetailsModal'),content=document.getElementById('hotelBookingDetailsContent');
  if(!modal||!content||!UUID.test(booking?.id||'')||property?.id!==booking.hotel_id||property.architecture_version!=='rooms_v2')throw Error('Invalid booking scope');
  const seq=++generation;modal.hidden=false;content.replaceChildren(el('div','table-loading','Loading verified order…'));
  const active=()=>seq===generation&&!modal.hidden;
  const repo=root.HotelsV2WorkspaceRepository;
  try{
   const [presentation,native]=await Promise.all([repo.getBookingsPaymentsPresentation(property.id,{publishedRoomsV2:true,limit:200}),client.rpc('hotel_v2_admin_dashboard_status_stage42',{p_booking_ids:[booking.id]})]);
   if(!active())return;
   const row=presentation.bookings.find(x=>x.booking_id===booking.id);
   if(!row||!UUID.test(row.reference))throw Error('Order could not be verified in the current history.');
   if(native.error||!Array.isArray(native.data)||native.data.length>1)throw Error('Native status unavailable');
   const state=native.data[0];
   if(state&&(state.booking_id!==booking.id||!['A','B','C'].includes(state.mode)||!['request_pending','payment_pending','confirmed','declined','cancelled','expired','payment_failed','compensation_required','compensated'].includes(state.status)||row.reference===booking.id))throw Error('Native status mismatch');
   if(!state&&row.reference!==booking.id)throw Error('Native order status missing');
   const status=state?.status||row.status;
   const statusLabel={request_pending:'Awaiting partner',payment_pending:'Awaiting payment',expired:'Payment expired',compensation_required:'Payment review required',payment_failed:'Payment failed',compensated:'Refund recorded',confirmed:'Confirmed',declined:'Declined',cancelled:'Cancelled'}[status]||String(status).replaceAll('_',' ');
   const wrap=el('div','hotel-v2-order-modal'),header=el('header','hv2-admin-head');
   header.append(el('h3','',label(property.name_i18n)||property.slug),el('span','hv2-admin-status',statusLabel));header.lastChild.dataset.status=status;
   wrap.append(header);
   const grid=el('div','hv2-admin-grid');
   grid.append(card('Reservation',[['Order reference',row.reference],['Booking ID',row.booking_id],['Check-in',row.arrival_date],['Check-out',row.departure_date],['Guests',row.guest_count],['Mode',state?.mode],['Payment deadline',state?.payment_deadline?new Date(state.payment_deadline).toLocaleString('en-GB',{timeZone:'Asia/Nicosia'})+' (Cyprus)':null],['Accommodation',(row.allocation||[]).map(x=>label(x.room_name_i18n)+' × '+x.units).join(', ')||label(booking.room_type_name)],['Created',booking.created_at]]),
    card('Customer',[['Name',booking.customer_name],['Email',booking.customer_email],['Phone',booking.customer_phone],['Notes',booking.notes]]),
    card('Financial details',[['Total',money(row.customer_total,row.currency)],['Recorded online payment',money(row.payment?.paid,row.payment?.currency||row.currency)],['Verified outstanding balance',money(row.payment?.remaining,row.payment?.currency||row.currency)],['Quoted commission',money(row.payment?.cypruseye_commission,row.currency)],['Quoted property share',money(row.payment?.partner_net,row.currency)],['Payment state',row.payment?.state]]));
   const controls=el('section','hv2-admin-card'),actions=el('div','hv2-admin-actions'),feedback=el('p','hv2-admin-feedback');feedback.setAttribute('role','status');
   controls.append(el('h4','','Booking controls'),el('p','hv2-admin-note','Dates, allocation, original quote and payment evidence are protected. Status changes must use verified workflow actions; payment is confirmed by Stripe.'));
   const reload=button('Refresh order');actions.append(reload);
   reload.onclick=async()=>{reload.disabled=true;try{const result=await client.from('hotel_bookings').select('*').eq('id',booking.id).eq('hotel_id',property.id).single();if(result.error||result.data?.id!==booking.id)throw Error('Order unavailable');if(active())await open({booking:result.data,property,client,refresh});}catch{if(active())feedback.textContent='Unable to refresh order.';}finally{reload.disabled=false;}};
   if(state&&status==='confirmed'){
    const reviewButton=button('Review cancellation');actions.append(reviewButton);
    reviewButton.onclick=async()=>{reviewButton.disabled=true;try{
     const review=await repo.previewCancellationV1(row.reference);
     if(!active())return;if(review.order_id!==row.reference||review.booking_id!==booking.id)throw Error('Scope mismatch');
     if(!review.can_cancel){feedback.textContent='Cancellation unavailable: '+review.blockers.join(', ');return;}
     const form=el('div','hv2-admin-form');form.append(el('p','hv2-admin-note','Cancel stay and release room nights. No refund is issued. Review the original terms and handle any refund manually in Stripe.'));
     const reason=el('select');reason.setAttribute('aria-label','Cancellation reason');for(const [v,t] of [['customer_request','Customer request'],['property_request','Property request'],['operational_issue','Operational issue']]){const opt=el('option','',t);opt.value=v;reason.append(opt);}
     const checked=el('input');checked.type='checkbox';checked.style.width='auto';const checkLabel=el('label');checkLabel.append(checked,document.createTextNode(' I reviewed the cancellation terms.'));const apply=button('Cancel stay',true);apply.disabled=true;checked.onchange=()=>{apply.disabled=!checked.checked;};
     form.append(reason,checkLabel,apply);controls.append(form);
     apply.onclick=async()=>{if(!active()||!checked.checked||!root.confirm('Cancel this stay and release room nights? No refund will be issued.'))return;apply.disabled=true;try{const result=await repo.cancelConfirmedV1(review,reason.value,true);if(result.status!=='cancelled')throw Error('Unverified cancellation');if(active()){feedback.textContent='Stay cancelled.';await refresh?.();if(active())reload.click();}}catch{if(active())feedback.textContent='Result not verified. Refresh before retrying.';}};
    }catch{if(active())feedback.textContent='Cancellation could not be reviewed.';}finally{reviewButton.disabled=false;}};
   }
   if(status==='payment_pending')controls.append(el('p','hv2-admin-note','Payment is awaiting the customer. The existing payment session and hold remain unchanged. No manual paid override is available.'));
   controls.append(actions,feedback);grid.append(controls);wrap.append(grid);
   content.replaceChildren(wrap);content.closest('.admin-modal-dialog')?.classList.add('hv2-order-dialog');
  }catch(error){if(active())content.replaceChildren(el('p','hv2-admin-note',error?.message||'Could not verify order. Refresh and retry.'));}
 }
 root.HotelV2OrderModal=Object.freeze({open});
})(window);
