from __future__ import annotations

import base64
import ctypes
import getpass
import hashlib
import hmac
import os
import platform
from ctypes import wintypes


class _DataBlob(ctypes.Structure):
    _fields_ = [("cbData", wintypes.DWORD), ("pbData", ctypes.POINTER(ctypes.c_byte))]


def _blob(data: bytes) -> tuple[_DataBlob, object]:
    buffer = ctypes.create_string_buffer(data)
    return _DataBlob(len(data), ctypes.cast(buffer, ctypes.POINTER(ctypes.c_byte))), buffer


def _local_key(salt: bytes, namespace: str = "Smart Notes") -> bytes:
    identity = f"{getpass.getuser()}|{platform.node()}|{namespace}".encode("utf-8")
    return hashlib.pbkdf2_hmac("sha256", identity, salt, 200_000, dklen=32)


def _fallback_protect(value: str) -> str:
    salt, nonce = os.urandom(16), os.urandom(16)
    key = _local_key(salt)
    plain = value.encode("utf-8")
    stream = b"".join(
        hmac.new(key, nonce + counter.to_bytes(4, "big"), hashlib.sha256).digest()
        for counter in range((len(plain) + 31) // 32)
    )
    encrypted = bytes(left ^ right for left, right in zip(plain, stream))
    tag = hmac.new(key, nonce + encrypted, hashlib.sha256).digest()
    return "local:" + base64.b64encode(salt + nonce + tag + encrypted).decode("ascii")


def _fallback_unprotect(value: str) -> str:
    payload = base64.b64decode(value.removeprefix("local:"))
    salt, nonce, tag, encrypted = payload[:16], payload[16:32], payload[32:64], payload[64:]
    key = None
    for namespace in ("Smart Notes", "AI Life OS Canvas"):
        candidate = _local_key(salt, namespace)
        expected = hmac.new(candidate, nonce + encrypted, hashlib.sha256).digest()
        if hmac.compare_digest(tag, expected):
            key = candidate
            break
    if key is None:
        raise ValueError("The locally encrypted secret cannot be decrypted")
    stream = b"".join(
        hmac.new(key, nonce + counter.to_bytes(4, "big"), hashlib.sha256).digest()
        for counter in range((len(encrypted) + 31) // 32)
    )
    return bytes(left ^ right for left, right in zip(encrypted, stream)).decode("utf-8")


def protect_secret(value: str) -> str:
    if os.name != "nt":
        return _fallback_protect(value)
    crypt32 = ctypes.windll.crypt32
    kernel32 = ctypes.windll.kernel32
    crypt32.CryptProtectData.argtypes = [
        ctypes.POINTER(_DataBlob), wintypes.LPCWSTR, ctypes.POINTER(_DataBlob),
        ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(_DataBlob),
    ]
    crypt32.CryptProtectData.restype = wintypes.BOOL
    kernel32.LocalFree.argtypes = [ctypes.c_void_p]
    source, source_buffer = _blob(value.encode("utf-8"))
    destination = _DataBlob()
    if not crypt32.CryptProtectData(
        ctypes.byref(source), "Smart Notes secret", None, None, None, 0,
        ctypes.byref(destination),
    ):
        return _fallback_protect(value)
    try:
        protected = ctypes.string_at(destination.pbData, destination.cbData)
        return "dpapi:" + base64.b64encode(protected).decode("ascii")
    finally:
        kernel32.LocalFree(destination.pbData)
        del source_buffer


def unprotect_secret(value: str) -> str:
    if value.startswith("local:"):
        return _fallback_unprotect(value)
    if os.name != "nt":
        raise RuntimeError("This secret was encrypted with Windows DPAPI and can only be read on Windows")
    crypt32 = ctypes.windll.crypt32
    kernel32 = ctypes.windll.kernel32
    crypt32.CryptUnprotectData.argtypes = [
        ctypes.POINTER(_DataBlob), ctypes.POINTER(wintypes.LPWSTR), ctypes.POINTER(_DataBlob),
        ctypes.c_void_p, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(_DataBlob),
    ]
    crypt32.CryptUnprotectData.restype = wintypes.BOOL
    kernel32.LocalFree.argtypes = [ctypes.c_void_p]
    source, source_buffer = _blob(base64.b64decode(value.removeprefix("dpapi:")))
    destination = _DataBlob()
    if not crypt32.CryptUnprotectData(
        ctypes.byref(source), None, None, None, None, 0, ctypes.byref(destination)
    ):
        raise ctypes.WinError()
    try:
        return ctypes.string_at(destination.pbData, destination.cbData).decode("utf-8")
    finally:
        kernel32.LocalFree(destination.pbData)
        del source_buffer
