-- CreateTable
CREATE TABLE "EsgMetric" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "metricKey" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "unit" TEXT,
    "year" INTEGER,
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EsgMetric_pkey" PRIMARY KEY ("id")
);
