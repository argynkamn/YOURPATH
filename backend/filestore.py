"""Құжат қоймасы: локалда backend/storage, production-да S3-үйлесімді жеке bucket.
Кілт форматы бірдей ("<user_id>/<uuid>.<ext>"), сондықтан дерекқордағы file_path өзгермейді."""
import os
from pathlib import Path

import config

ROOT = Path(__file__).resolve().parent / "storage"


def is_s3():
    if config.STORAGE_BACKEND == "s3":
        return True
    if config.ON_VERCEL:
        raise RuntimeError("Vercel-де STORAGE_BACKEND=s3 болуы керек")
    return False


def client():
    import boto3
    from botocore.config import Config
    return boto3.client(
        "s3",
        endpoint_url=os.getenv("S3_ENDPOINT_URL") or None,
        region_name=os.getenv("S3_REGION", "auto"),
        aws_access_key_id=os.environ["S3_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["S3_SECRET_ACCESS_KEY"],
        config=Config(signature_version="s3v4", s3={"addressing_style": "path"},
                      request_checksum_calculation="when_required",
                      response_checksum_validation="when_required"),
    )


def bucket():
    return os.environ["S3_BUCKET"]


def save(key, data, mime):
    if is_s3():
        client().put_object(Bucket=bucket(), Key=key, Body=data, ContentType=mime)
    else:
        (ROOT / key).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / key).write_bytes(data)


def delete(key):
    try:
        if is_s3():
            client().delete_object(Bucket=bucket(), Key=key)
        else:
            (ROOT / key).unlink()
    except Exception as exc:  # файл қалып қойса, деректер жоғалмайды
        print("filestore delete failed:", type(exc).__name__)


def stream(key):
    """Файл бөліктерінің итераторы, табылмаса None."""
    if is_s3():
        from botocore.exceptions import ClientError
        try:
            body = client().get_object(Bucket=bucket(), Key=key)["Body"]
        except ClientError as exc:
            if exc.response["Error"]["Code"] in ("NoSuchKey", "404"):
                return None
            raise
        return body.iter_chunks(65536)
    path = (ROOT / key).resolve()
    if ROOT.resolve() not in path.parents or not path.is_file():
        return None
    return iter([path.read_bytes()])


def upload_url(key, mime, size):
    return client().generate_presigned_url(
        "put_object", ExpiresIn=600,
        Params={"Bucket": bucket(), "Key": key, "ContentType": mime, "ContentLength": size},
    )


def size_of(key):
    from botocore.exceptions import ClientError
    try:
        return client().head_object(Bucket=bucket(), Key=key)["ContentLength"]
    except ClientError:
        return None


def move(src, dst):
    client().copy_object(Bucket=bucket(), Key=dst, CopySource={"Bucket": bucket(), "Key": src})
    delete(src)
