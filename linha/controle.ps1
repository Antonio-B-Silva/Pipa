# Aperta uma tecla em uma TV Samsung pela rede de casa, como o controle remoto.
# Le {"ip","token","pin","key"} da entrada, para o token nao aparecer na lista
# de processos. Responde uma linha: ok|token|pin, negado, sem-resposta,
# outra-tv ou erro.
# "pin" e a digital do certificado, guardada na primeira vez: a TV assina o
# proprio certificado, entao so a digital diz que ainda e a mesma TV.
# Fala WebSocket direto no socket: o ClientWebSocket do Windows conecta nesta
# TV, mas nunca entrega o que ela responde.
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System @"
using System; using System.IO; using System.Net.Security; using System.Net.Sockets; using System.Security.Authentication; using System.Security.Cryptography; using System.Text; using System.Text.RegularExpressions; using System.Threading;
public static class Controle {
  static byte[] Ler(Stream s, int n) {
    var b = new byte[n]; int o = 0;
    while (o < n) { int r = s.Read(b, o, n - o); if (r <= 0) throw new EndOfStreamException(); o += r; }
    return b;
  }
  static void Mandar(Stream s, int tipo, byte[] d) {
    var m = new byte[4]; using (var g = RandomNumberGenerator.Create()) g.GetBytes(m);
    var f = new MemoryStream(); f.WriteByte((byte)(0x80 | tipo));
    if (d.Length < 126) f.WriteByte((byte)(0x80 | d.Length));
    else { f.WriteByte(0x80 | 126); f.WriteByte((byte)(d.Length >> 8)); f.WriteByte((byte)d.Length); }
    f.Write(m, 0, 4); for (int i = 0; i < d.Length; i++) f.WriteByte((byte)(d[i] ^ m[i % 4]));
    var a = f.ToArray(); s.Write(a, 0, a.Length); s.Flush();
  }
  // Uma mensagem inteira, ou null quando a TV fecha.
  static string Receber(Stream s) {
    var tudo = new MemoryStream();
    while (true) {
      var c = Ler(s, 2); int tipo = c[0] & 15; long n = c[1] & 127;
      if (n == 126) { var x = Ler(s, 2); n = (x[0] << 8) | x[1]; }
      else if (n == 127) { n = 0; foreach (var y in Ler(s, 8)) n = (n << 8) | y; }
      if (n < 0 || n + tudo.Length > 1048576) throw new InvalidDataException();
      var d = Ler(s, (int)n);
      if (tipo == 8) return null;
      if (tipo == 9) { Mandar(s, 10, d); continue; }
      if (tipo == 10) continue;
      tudo.Write(d, 0, d.Length);
      if ((c[0] & 0x80) != 0) return Encoding.UTF8.GetString(tudo.ToArray());
    }
  }
  public static string Apertar(string ip, string token, string pin, string key, int espera) {
    string visto = ""; bool acabou = false;
    using (var tcp = new TcpClient()) {
      using (var fim = new Timer(o => { acabou = true; tcp.Close(); }, null, espera, Timeout.Infinite)) {
        try {
          tcp.Connect(ip, 8002);
          using (var s = new SslStream(tcp.GetStream(), false, (o, cert, chain, e) => {
            using (var h = SHA256.Create()) visto = BitConverter.ToString(h.ComputeHash(cert.GetRawCertData())).Replace("-", "");
            return pin == "" || pin == visto;
          })) {
            s.AuthenticateAsClient(ip, null, SslProtocols.Tls12, false);
            var chave = new byte[16]; using (var g = RandomNumberGenerator.Create()) g.GetBytes(chave);
            var url = "/api/v2/channels/samsung.remote.control?name=" + Uri.EscapeDataString(Convert.ToBase64String(Encoding.UTF8.GetBytes("Pipa")));
            if (token != "") url += "&token=" + Uri.EscapeDataString(token);
            var q = Encoding.ASCII.GetBytes("GET " + url + " HTTP/1.1\r\nHost: " + ip + ":8002\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: " + Convert.ToBase64String(chave) + "\r\nSec-WebSocket-Version: 13\r\n\r\n");
            s.Write(q, 0, q.Length); s.Flush();
            var cab = new StringBuilder();
            while (!cab.ToString().EndsWith("\r\n\r\n")) { if (cab.Length > 16384) return "erro"; cab.Append((char)Ler(s, 1)[0]); }
            if (!cab.ToString().StartsWith("HTTP/1.1 101")) return "erro";
            while (true) {
              var m = Receber(s);
              if (m == null || m.Contains("ms.channel.unauthorized")) return "negado";
              if (m.Contains("ms.channel.timeOut")) return "sem-resposta";
              if (!m.Contains("ms.channel.connect\"")) continue;
              var achou = Regex.Match(m, "\"token\"\\s*:\\s*\"([0-9A-Za-z]+)\"");
              if (achou.Success) token = achou.Groups[1].Value;
              if (key != "") {
                Mandar(s, 1, Encoding.UTF8.GetBytes("{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"Click\",\"DataOfCmd\":\"" + key + "\",\"Option\":\"false\",\"TypeOfRemote\":\"SendRemoteKey\"}}"));
                Thread.Sleep(400);
              }
              return "ok|" + token + "|" + visto;
            }
          }
        } catch (Exception) {
          if (acabou) return "sem-resposta";
          return pin != "" && visto != "" && pin != visto ? "outra-tv" : "erro";
        }
      }
    }
  }
}
"@
$p = [Console]::In.ReadToEnd() | ConvertFrom-Json
if ($p.key -notmatch '^(KEY_[A-Z]+)?$' -or -not ($p.ip -as [Net.IPAddress])) { 'erro'; exit }
# Sem token, a TV pergunta na tela; da tempo de responder.
$espera = if ($p.token) { 6000 } else { 45000 }
[Controle]::Apertar($p.ip, $p.token, $p.pin, $p.key, $espera)
