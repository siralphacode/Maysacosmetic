CREATE TRIGGER mc_refund_limit BEFORE INSERT ON mc_refunds WHEN NEW.status<>'failed' BEGIN
 SELECT CASE WHEN NEW.amount_pence+COALESCE((SELECT SUM(amount_pence) FROM mc_refunds WHERE payment_id=NEW.payment_id AND status<>'failed'),0)>(SELECT amount_pence FROM mc_payments WHERE id=NEW.payment_id) THEN RAISE(ABORT,'REFUND_EXCEEDS_PAYMENT') END;
END;
CREATE TRIGGER mc_shipping_guard BEFORE UPDATE OF status ON mc_orders WHEN NEW.status='shipped' AND OLD.status<>'shipped' BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM mc_shipments WHERE order_id=NEW.id AND tracking_number<>'') THEN RAISE(ABORT,'SHIPMENT_REQUIRED') END;
END;
CREATE TRIGGER mc_session_owner BEFORE INSERT ON mc_sessions BEGIN
 SELECT CASE WHEN (NEW.audience='admin' AND NOT EXISTS(SELECT 1 FROM mc_administrators WHERE id=NEW.principal_id)) OR (NEW.audience<>'admin' AND NOT EXISTS(SELECT 1 FROM mc_customers WHERE id=NEW.principal_id)) THEN RAISE(ABORT,'INVALID_SESSION_OWNER') END;
END;
