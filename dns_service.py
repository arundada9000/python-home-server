"""Announces names such as http://sajilo.local on the local network (mDNS)."""
import logging
import socket

from zeroconf import ServiceInfo, Zeroconf

log = logging.getLogger("sajilocloud.names")


def local_ip():
    """This computer's address on the Wi-Fi. Opening a UDP socket picks the route; nothing is sent."""
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


class DNSService:
    def __init__(self, port, aliases=None, ip=None):
        self.port, self.aliases = port, list(aliases or [])
        self.ip_address = ip or local_ip()
        self.infos = []
        try:
            self.zeroconf = Zeroconf(interfaces=[self.ip_address])
        except OSError:
            self.zeroconf = Zeroconf()

    def register(self):
        """Announce every name. Returns the ones that worked."""
        done = []
        for alias in self.aliases:
            info = ServiceInfo("_http._tcp.local.", f"{alias}._http._tcp.local.", addresses=[socket.inet_aton(self.ip_address)],
                               port=self.port, server=f"{alias}.local.", properties={"desc": "SajiloCloud"})
            try:
                self.zeroconf.register_service(info)
                self.infos.append(info)
                done.append(f"{alias}.local")
            except Exception as e:  # usually another computer already has this name
                log.warning("The name %s.local isn't available: %s", alias, type(e).__name__)
        return done

    def unregister(self):
        for info in self.infos:
            try:
                self.zeroconf.unregister_service(info)
            except Exception as e:
                log.debug("Couldn't withdraw a name: %s", e)
        self.infos = []
        self.zeroconf.close()
