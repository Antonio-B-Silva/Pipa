# lounge

Biblioteca em Blood para conversar com o YouTube de uma TV pelo protocolo Lounge: vincular com o código da TV, receber o que está tocando e mandar tocar, pausar ou trocar.

Ela não faz acesso à rede. Monta os pedidos e lê as respostas; quem usa decide como enviar (o Pipa faz isso em `linha/net.blood`). Por isso os testes rodam sem internet: `blood test`.

O protocolo não é documentado oficialmente e pode mudar.
