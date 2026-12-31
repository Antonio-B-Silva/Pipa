# Presses one key on a Samsung TV over the home network, like its remote.
# Reads {"ip","token","pin","key"} from stdin, so that the token never shows in
# the process list. Answers one line: ok|token|pin, denied, silent, changed or error.
# "pin" is the certificate's fingerprint, kept the first time: the TV signs its
# own certificate, so only the fingerprint tells that it is still the same TV.
# Speaks WebSocket straight on the socket: the ClientWebSocket of Windows
# connects to this TV but never delivers what it answers.
$ErrorActionPreference = 'Stop'
Add-Type -ReferencedAssemblies System @"
using System; using System.IO; using System.Net.Security; using System.Net.Sockets; using System.Security.Authentication; using System.Security.Cryptography; using System.Text; using System.Text.RegularExpressions; using System.Threading;
public static class RemoteControl {
  static byte[] Read(Stream s, int n) {
    var b = new byte[n]; int o = 0;
    while (o < n) { int r = s.Read(b, o, n - o); if (r <= 0) throw new EndOfStreamException(); o += r; }
    return b;
  }
  static void Send(Stream s, int kind, byte[] d) {
    var m = new byte[4]; using (var g = RandomNumberGenerator.Create()) g.GetBytes(m);
    var f = new MemoryStream(); f.WriteByte((byte)(0x80 | kind));
    if (d.Length < 126) f.WriteByte((byte)(0x80 | d.Length));
    else { f.WriteByte(0x80 | 126); f.WriteByte((byte)(d.Length >> 8)); f.WriteByte((byte)d.Length); }
    f.Write(m, 0, 4); for (int i = 0; i < d.Length; i++) f.WriteByte((byte)(d[i] ^ m[i % 4]));
    var a = f.ToArray(); s.Write(a, 0, a.Length); s.Flush();
  }
  // One whole message, or null when the TV closes.
  static string Receive(Stream s) {
    var whole = new MemoryStream();
    while (true) {
      var c = Read(s, 2); int kind = c[0] & 15; long n = c[1] & 127;
      if (n == 126) { var x = Read(s, 2); n = (x[0] << 8) | x[1]; }
      else if (n == 127) { n = 0; foreach (var y in Read(s, 8)) n = (n << 8) | y; }
      if (n < 0 || n + whole.Length > 1048576) throw new InvalidDataException();
      var d = Read(s, (int)n);
      if (kind == 8) return null;
      if (kind == 9) { Send(s, 10, d); continue; }
      if (kind == 10) continue;
      whole.Write(d, 0, d.Length);
      if ((c[0] & 0x80) != 0) return Encoding.UTF8.GetString(whole.ToArray());
    }
  }
  public static string Press(string ip, string token, string pin, string key, int wait) {
    string seen = ""; bool expired = false;
    using (var tcp = new TcpClient()) {
      using (var deadline = new Timer(o => { expired = true; tcp.Close(); }, null, wait, Timeout.Infinite)) {
        try {
          tcp.Connect(ip, 8002);
          using (var s = new SslStream(tcp.GetStream(), false, (o, cert, chain, e) => {
            using (var h = SHA256.Create()) seen = BitConverter.ToString(h.ComputeHash(cert.GetRawCertData())).Replace("-", "");
            return pin == "" || pin == seen;
          })) {
            s.AuthenticateAsClient(ip, null, SslProtocols.Tls12, false);
            var nonce = new byte[16]; using (var g = RandomNumberGenerator.Create()) g.GetBytes(nonce);
            var url = "/api/v2/channels/samsung.remote.control?name=" + Uri.EscapeDataString(Convert.ToBase64String(Encoding.UTF8.GetBytes("Pipa")));
            if (token != "") url += "&token=" + Uri.EscapeDataString(token);
            var q = Encoding.ASCII.GetBytes("GET " + url + " HTTP/1.1\r\nHost: " + ip + ":8002\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: " + Convert.ToBase64String(nonce) + "\r\nSec-WebSocket-Version: 13\r\n\r\n");
            s.Write(q, 0, q.Length); s.Flush();
            var head = new StringBuilder();
            while (!head.ToString().EndsWith("\r\n\r\n")) { if (head.Length > 16384) return "error"; head.Append((char)Read(s, 1)[0]); }
            if (!head.ToString().StartsWith("HTTP/1.1 101")) return "error";
            while (true) {
              var m = Receive(s);
              if (m == null || m.Contains("ms.channel.unauthorized")) return "denied";
              if (m.Contains("ms.channel.timeOut")) return "silent";
              if (!m.Contains("ms.channel.connect\"")) continue;
              var found = Regex.Match(m, "\"token\"\\s*:\\s*\"([0-9A-Za-z]+)\"");
              if (found.Success) token = found.Groups[1].Value;
              if (key != "") {
                Send(s, 1, Encoding.UTF8.GetBytes("{\"method\":\"ms.remote.control\",\"params\":{\"Cmd\":\"Click\",\"DataOfCmd\":\"" + key + "\",\"Option\":\"false\",\"TypeOfRemote\":\"SendRemoteKey\"}}"));
                Thread.Sleep(400);
              }
              return "ok|" + token + "|" + seen;
            }
          }
        } catch (Exception) {
          if (expired) return "silent";
          return pin != "" && seen != "" && pin != seen ? "changed" : "error";
        }
      }
    }
  }
}
"@
$p = [Console]::In.ReadToEnd() | ConvertFrom-Json
if ($p.key -notmatch '^(KEY_[A-Z]+)?$' -or -not ($p.ip -as [Net.IPAddress])) { 'error'; exit }
# Without a token the TV asks on screen: leave time to answer.
$wait = if ($p.token) { 6000 } else { 45000 }
[RemoteControl]::Press($p.ip, $p.token, $p.pin, $p.key, $wait)
