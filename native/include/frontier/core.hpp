#pragma once
#include <cstdint>
extern "C" {
std::int32_t frontier_abi_version() noexcept;
std::int32_t frontier_extract(std::int32_t requested, std::int32_t available, std::int32_t free_capacity) noexcept;
}
