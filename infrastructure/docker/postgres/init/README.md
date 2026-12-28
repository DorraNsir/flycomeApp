# PostgreSQL init scripts

Optional `*.sql` or `*.sh` files placed here run in alphabetical order, **once**, when the
database volume is created for the first time.

Use them only for things Prisma does not manage, such as extra roles. Tables, columns, indexes and
extensions belong in Prisma migrations, because existing volumes never re-run these scripts.
