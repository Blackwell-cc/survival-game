"""Portable source binding. Canonical art remains exact binary bytes.
sha256-utf8-lf: strict UTF-8 decode; strip optional UTF-8 BOM; map CRLF/CR to LF;
encode UTF-8 without BOM. Do not strip spaces, reformat JSON, or add/remove EOF LF.
sha256-bytes: SHA-256 of the exact byte stream, including PNG/GIF container bytes.
"""
import hashlib
TEXT_POLICY='sha256-utf8-lf'
BINARY_POLICY='sha256-bytes'
def utf8_lf(data):
 return data.decode('utf-8-sig').replace('\r\n','\n').replace('\r','\n').encode('utf-8')
def digest(data,policy=BINARY_POLICY):
 if policy==TEXT_POLICY:data=utf8_lf(data)
 elif policy!=BINARY_POLICY:raise ValueError('Unsupported hash policy: '+policy)
 return hashlib.sha256(data).hexdigest()
