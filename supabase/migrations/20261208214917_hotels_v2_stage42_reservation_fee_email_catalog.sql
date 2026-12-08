BEGIN;
INSERT INTO public.email_template_catalog
 (key,group_key,label,recipient,source_key,description,required_variables,preview_content,is_active,production_enabled)
VALUES ('hotel_reservation_fee_requested','Hotels','Hotel reservation fee request','Customer',
 'send-admin-notification:event=hotel_stay_status_v1/payment_required',
 'Hotels V2 Mode A only. Editable subject, heading, introduction, CTA and optional custom body. Verified booking reference, dates, reservation fee, Cyprus-time deadline, payment button and payment conditions are appended automatically.',ARRAY['booking_reference','hotel_name','stay_dates','reservation_fee','currency','payment_deadline','payment_url'],
 $hotel_email${"pl":{"subject":"Dokończ rezerwację w {{hotel_name}}","heading":"Partner zaakceptował Twoje zapytanie","intro":"Twój termin jest dostępny. Dokończ rezerwację, opłacając opłatę rezerwacyjną CyprusEye bezpiecznie przez Stripe.","cta":"Opłać rezerwację"},"en":{"subject":"Complete your booking at {{hotel_name}}","heading":"Your request has been accepted","intro":"Your requested dates are available. Complete your booking by securely paying the CyprusEye reservation fee through Stripe.","cta":"Pay reservation fee"},"he":{"subject":"השלמת ההזמנה ב-{{hotel_name}}","heading":"בקשת ההזמנה שלך אושרה","intro":"התאריכים שביקשת זמינים. יש להשלים את ההזמנה באמצעות תשלום מאובטח של דמי ההזמנה של CyprusEye דרך Stripe.","cta":"תשלום דמי הזמנה"}}$hotel_email$::jsonb,true,false)
ON CONFLICT (key) DO NOTHING;
INSERT INTO public.email_template_versions
 (template_key,version_number,status,content,required_variables,notes,published_at)
SELECT key,1,'published',preview_content,required_variables,'Initial Hotels V2 reservation fee template; live sending intentionally disabled until the renderer is deployed.',now()
FROM public.email_template_catalog c
WHERE c.key='hotel_reservation_fee_requested' AND NOT EXISTS
 (SELECT 1 FROM public.email_template_versions v WHERE v.template_key=c.key);
UPDATE public.email_template_catalog c
 SET active_version_id=v.id,updated_at=now()
FROM public.email_template_versions v
WHERE c.key='hotel_reservation_fee_requested' AND c.active_version_id IS NULL
 AND v.template_key=c.key AND v.version_number=1 AND v.status='published';
COMMIT;
