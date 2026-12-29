"""Creates the database tables from the models. The repository has no migrations yet, so an empty database needs this."""
import app.models.household, app.models.matching, app.models.planning, app.models.receipt, app.models.settlement, app.models.user  # noqa: F401,E401
from app.core.database import Base, engine

Base.metadata.create_all(bind=engine)
