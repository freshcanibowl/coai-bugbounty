import tls from "node:tls";

/** TLS certificate inspection (connect + read peer cert, no active probing). */
export async function run(host) {
  const record = { module: "tls", ok: false, data: {}, error: null };
  await new Promise((resolve) => {
    let settled = false;
    const done = (data, error = null) => {
      if (settled) return;
      settled = true;
      if (error) {
        record.error = error;
      } else {
        record.ok = true;
        record.data = data;
      }
      resolve();
    };
    try {
      const socket = tls.connect({ host, port: 443, servername: host, timeout: 10000 }, () => {
        const cert = socket.getPeerCertificate();
        const validTo = cert?.valid_to ? new Date(cert.valid_to) : null;
        const daysLeft = validTo ? Math.round((validTo - Date.now()) / 86400000) : null;
        done({
          subject: cert?.subject?.CN ?? null,
          issuer: cert?.issuer?.O ?? cert?.issuer?.CN ?? null,
          validFrom: cert?.valid_from ?? null,
          validTo: cert?.valid_to ?? null,
          daysLeft,
          authorized: socket.authorized,
          authorizationError: socket.authorizationError?.message ?? null,
          protocol: socket.getProtocol(),
        });
      });
      socket.on("error", (e) => done(null, `TLS 连接失败: ${e.message}`));
      socket.on("timeout", () => {
        socket.destroy();
        done(null, "TLS 连接超时");
      });
    } catch (e) {
      done(null, `TLS 错误: ${e.message}`);
    }
  });
  return record;
}
