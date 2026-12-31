# lounge

A Blood library to talk to YouTube on a TV through the Lounge protocol: link with the TV's code, receive what is playing and ask it to play, pause or swap.

It does no networking. It builds the requests and reads the answers, and whoever uses it decides how to send them (Pipa does that in `packages/link/net.blood`). That is why the tests run offline: `blood test`.

The protocol is not officially documented and may change.
