import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectServiceClient, Public, ServiceClient } from '@app/common';
import { SearchPatterns, SearchQueryDto, ServiceName, type SearchResult } from '@app/contracts';

@ApiTags('discovery')
@Controller('search')
export class SearchController {
  constructor(@InjectServiceClient(ServiceName.SEARCH) private readonly search: ServiceClient) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Faceted search over castings, profiles and projects' })
  query(@Query() query: SearchQueryDto): Promise<SearchResult> {
    return this.search.send(SearchPatterns.QUERY, query);
  }
}
